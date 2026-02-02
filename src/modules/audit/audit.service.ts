import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from '../../common/entities/audit-log.entity';
import { CreateAuditLogDto, AuditLogFilterDto } from '../../common/dto';

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(
    @InjectRepository(AuditLog)
    private auditLogRepo: Repository<AuditLog>,
  ) {}

  async log(data: CreateAuditLogDto): Promise<void> {
    try {
      const auditLog = this.auditLogRepo.create(data);
      await this.auditLogRepo.save(auditLog);
    } catch (error) {
      // Silent fail - don't break main operations
      this.logger.error(`Failed to create audit log: ${error.message}`);
    }
  }

  async findAll(
    filters: AuditLogFilterDto,
  ): Promise<{ data: AuditLog[]; total: number }> {
    const query = this.applyFilters(filters);

    const [data, total] = await query
      .orderBy('audit.timestamp', 'DESC')
      .take(filters.limit || 100)
      .skip(filters.offset || 0)
      .getManyAndCount();

    return { data, total };
  }

  async findAllForExport(filters: AuditLogFilterDto): Promise<AuditLog[]> {
    const query = this.applyFilters(filters);
    return query.orderBy('audit.timestamp', 'DESC').getMany();
  }

  private applyFilters(filters: AuditLogFilterDto) {
    const query = this.auditLogRepo.createQueryBuilder('audit');

    // Date range filter
    if (filters.startDate) {
      query.andWhere('audit.timestamp >= :startDate', {
        startDate: filters.startDate,
      });
    }
    if (filters.endDate) {
      query.andWhere('audit.timestamp <= :endDate', {
        endDate: filters.endDate,
      });
    }

    // Action type filter
    if (filters.actions?.length > 0) {
      query.andWhere('audit.action IN (:...actions)', {
        actions: filters.actions,
      });
    }

    // Entity type filter
    if (filters.entityTypes?.length > 0) {
      query.andWhere('audit.entityType IN (:...entityTypes)', {
        entityTypes: filters.entityTypes,
      });
    }

    // User filter (supports multiple users)
    if (filters.userNames?.length > 0) {
      query.andWhere('audit.userName IN (:...userNames)', {
        userNames: filters.userNames,
      });
    }

    // IP address filter
    if (filters.ipAddress) {
      query.andWhere('audit.ipAddress LIKE :ipAddress', {
        ipAddress: `%${filters.ipAddress}%`,
      });
    }

    // Search across multiple fields
    if (filters.search) {
      query.andWhere(
        '(audit.entityIdentifier LIKE :search OR audit.userName LIKE :search OR audit.ipAddress LIKE :search OR audit.entityType LIKE :search)',
        { search: `%${filters.search}%` },
      );
    }

    return query;
  }

  async getStats(): Promise<any> {
    const totalLogs = await this.auditLogRepo.count();

    const actionStats = await this.auditLogRepo
      .createQueryBuilder('audit')
      .select('audit.action', 'action')
      .addSelect('COUNT(*)', 'count')
      .groupBy('audit.action')
      .getRawMany();

    const entityStats = await this.auditLogRepo
      .createQueryBuilder('audit')
      .select('audit.entityType', 'entityType')
      .addSelect('COUNT(*)', 'count')
      .groupBy('audit.entityType')
      .getRawMany();

    return { totalLogs, actionStats, entityStats };
  }

  // Helper to get unique values for filters
  async getUniqueUsers(): Promise<string[]> {
    const results = await this.auditLogRepo
      .createQueryBuilder('audit')
      .select('DISTINCT audit.userName', 'userName')
      .where('audit.userName IS NOT NULL')
      .getRawMany();
    return results.map((r) => r.userName).filter(Boolean);
  }

  async getEntityTypes(): Promise<string[]> {
    const results = await this.auditLogRepo
      .createQueryBuilder('audit')
      .select('DISTINCT audit.entityType', 'entityType')
      .getRawMany();
    return results.map((r) => r.entityType);
  }
}
