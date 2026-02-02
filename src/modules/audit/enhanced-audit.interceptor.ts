import {
  Injectable,
  Logger,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { DataSource } from 'typeorm';
import { AuditService } from './audit.service';
import { CreateAuditLogDto } from '../../common/dto';
import { maskPii } from './pii-mask.util';

@Injectable()
export class EnhancedAuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger(EnhancedAuditInterceptor.name);

  constructor(
    private readonly auditService: AuditService,
    private readonly dataSource: DataSource,
  ) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<any>> {
    const request = context.switchToHttp().getRequest();
    const { method, url, body, ip, headers } = request;

    // Skip GET requests (only track mutations)
    if (method === 'GET') {
      return next.handle();
    }

    const action = this.getActionFromMethod(method);
    const entityInfo = this.parseEntityFromUrl(url);
    const entityId = this.extractEntityId(request);

    // Skip if we can't determine entity info or action
    if (!action || !entityInfo) {
      return next.handle();
    }

    // Fetch old values for UPDATE/DELETE
    let oldEntity = null;
    if (
      (method === 'PUT' || method === 'PATCH' || method === 'DELETE') &&
      entityId
    ) {
      oldEntity = await this.fetchOldEntity(entityInfo.entityType, entityId);
    }

    return next.handle().pipe(
      tap(async (response) => {
        const newEntity = response || body;

        // Mask PII fields before storing in audit log
        const maskedOld = oldEntity
          ? maskPii(oldEntity, entityInfo.entityType)
          : null;
        const maskedNew = newEntity
          ? maskPii(newEntity, entityInfo.entityType)
          : null;

        await this.auditService.log({
          action,
          entityType: entityInfo.entityType,
          entityId: newEntity?.id || entityId,
          entityIdentifier: this.getEntityIdentifier(
            newEntity || oldEntity,
            entityInfo.entityType,
          ),
          userName: this.getUserFromRequest(request),
          userEmail: null,
          oldValues: maskedOld ? JSON.stringify(maskedOld) : null,
          newValues: method !== 'DELETE' ? JSON.stringify(maskedNew) : null,
          changedFields: this.getChangedFields(oldEntity, newEntity),
          ipAddress: ip,
          userAgent: headers['user-agent'],
          timestamp: new Date(),
        } as CreateAuditLogDto);
      }),
      catchError((error) => {
        // Log failed attempts too
        this.auditService.log({
          action: `${action}_FAILED`,
          entityType: entityInfo.entityType,
          entityId: entityId,
          userName: this.getUserFromRequest(request),
          metadata: JSON.stringify({ error: error.message }),
          timestamp: new Date(),
        } as CreateAuditLogDto);
        throw error;
      }),
    );
  }

  private getActionFromMethod(method: string): string | null {
    const actionMap = {
      POST: 'CREATE',
      PUT: 'UPDATE',
      PATCH: 'UPDATE',
      DELETE: 'DELETE',
    };
    return actionMap[method] || null;
  }

  private parseEntityFromUrl(url: string): any {
    // Match patterns like /api/employees, /api/roles/projects
    const entityPatterns = {
      '/api/employees': 'Employee',
      '/api/roles/projects': 'Project',
      '/api/roles/operational': 'OperationalRole',
      '/api/roles/users': 'User',
      '/api/resource-allocations': 'ResourceAllocation',
      '/api/workflow': 'WorkflowInstance',
      '/api/master-data': 'MasterData',
      '/api/my-profile': 'MyProfile',
    };

    for (const [pattern, entityType] of Object.entries(entityPatterns)) {
      if (url.includes(pattern)) {
        return { entityType };
      }
    }
    return null;
  }

  private extractEntityId(request: any): number | string | null {
    // Extract ID from URL params (can be number or UUID string for workflows)
    const id = request.params?.id;
    if (!id) return null;

    // Try to parse as number, otherwise return as string (for UUIDs)
    const numericId = parseInt(id);
    return isNaN(numericId) ? id : numericId;
  }

  private getEntityIdentifier(data: any, entityType: string): string {
    const identifierMap = {
      Employee: data?.employeeId,
      Project: data?.projectId,
      User: data?.email,
      OperationalRole: data?.name,
      ResourceAllocation: data?.employeeId ? `Employee ${data.employeeId} - Project ${data.projectId}` : `ID: ${data?.id}`,
      WorkflowInstance: data?.workflowType ? `${data.workflowType} - ${data.id}` : `ID: ${data?.id}`,
      MasterData: data?.code || data?.categoryCode || `ID: ${data?.id}`,
      MyProfile: data?.employeeId || `ID: ${data?.id}`,
    };
    return identifierMap[entityType] || `ID: ${data?.id}`;
  }

  private getUserFromRequest(request: any): string {
    // For now, return 'System'. Will integrate with auth later
    return request.user?.name || request.headers['x-user-name'] || 'System';
  }

  private getChangedFields(oldValues: any, newValues: any): string | null {
    if (!oldValues || !newValues) return null;

    const changed: string[] = [];
    Object.keys(newValues).forEach((key) => {
      if (JSON.stringify(oldValues[key]) !== JSON.stringify(newValues[key])) {
        changed.push(key);
      }
    });

    return changed.length > 0 ? JSON.stringify(changed) : null;
  }

  private async fetchOldEntity(
    entityType: string,
    entityId: number | string,
  ): Promise<any> {
    const entityMap = {
      Employee: 'employees',
      Project: 'projects',
      User: 'users',
      OperationalRole: 'operational_roles',
      ResourceAllocation: 'resource_allocations',
      WorkflowInstance: 'workflow_instances',
      MasterData: 'master_data_values',
      MyProfile: 'employees',
    };

    const tableName = entityMap[entityType];
    if (!tableName) return null;

    try {
      const result = await this.dataSource.query(
        `SELECT * FROM ${tableName} WHERE id = $1`,
        [entityId],
      );

      return result[0] || null;
    } catch (error) {
      this.logger.error(`Error fetching old entity: ${error.message}`);
      return null;
    }
  }
}
