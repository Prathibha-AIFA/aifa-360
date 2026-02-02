import { Injectable, Logger, NotFoundException, BadRequestException, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WorkflowInstance } from '../../common/entities/workflow-instance.entity';
import { WorkflowTransition } from '../../common/entities/workflow-transition.entity';
import { Project } from '../../common/entities/project.entity';
import { projectIntakeWorkflow } from './definitions/project-intake-workflow';
import { resourceIntakeWorkflow } from './definitions/resource-intake-workflow';
import { ResourceAllocationsService } from '../resource-allocations/resource-allocations.service';

@Injectable()
export class WorkflowService {
  private readonly logger = new Logger(WorkflowService.name);

  constructor(
    @InjectRepository(WorkflowInstance)
    private workflowInstanceRepository: Repository<WorkflowInstance>,
    @InjectRepository(WorkflowTransition)
    private workflowTransitionRepository: Repository<WorkflowTransition>,
    @InjectRepository(Project)
    private projectRepository: Repository<Project>,
    @Inject(forwardRef(() => ResourceAllocationsService))
    private resourceAllocationsService: ResourceAllocationsService,
  ) {}

  // Get workflow definition based on type
  private getWorkflowDefinition(workflowType: string) {
    switch (workflowType) {
      case 'project-intake':
        return projectIntakeWorkflow;
      case 'resource-intake':
        return resourceIntakeWorkflow;
      default:
        throw new BadRequestException(`Unknown workflow type: ${workflowType}`);
    }
  }

  // Create a new workflow instance
  async createWorkflow(
    workflowType: string,
    projectId?: number,
    parentWorkflowId?: string,
    initiatedBy?: string,
    initialContext: any = {},
  ): Promise<WorkflowInstance> {
    const workflow = this.getWorkflowDefinition(workflowType);
    const initialState = workflow.states[0]; // First state is the initial state

    const instance = this.workflowInstanceRepository.create({
      workflowType,
      currentState: initialState,
      projectId,
      parentWorkflowId,
      initiatedBy,
      contextData: JSON.stringify(initialContext),
      currentAssignee: this.getAssigneeForState(workflowType, initialState),
      isCompleted: false,
      isRejected: false,
    });

    const savedInstance = await this.workflowInstanceRepository.save(instance);

    // Log initial transition
    await this.logTransition(
      savedInstance.id,
      'DRAFT',
      initialState,
      'CREATE',
      'SYSTEM',
      'SYSTEM',
      true,
      null,
      null,
    );

    return savedInstance;
  }

  // Get workflow instance by ID
  async getWorkflowInstance(id: string): Promise<WorkflowInstance> {
    const instance = await this.workflowInstanceRepository.findOne({
      where: { id },
      relations: ['project'],
    });

    if (!instance) {
      throw new NotFoundException(`Workflow instance ${id} not found`);
    }

    return instance;
  }

  // Get all workflow instances for a project
  async getWorkflowsByProject(projectId: number): Promise<WorkflowInstance[]> {
    return this.workflowInstanceRepository.find({
      where: { projectId },
      order: { createdAt: 'DESC' },
    });
  }

  // Get all workflow instances for a project filtered by type
  async getWorkflowsByProjectAndType(projectId: number, workflowType: string): Promise<WorkflowInstance[]> {
    return this.workflowInstanceRepository.find({
      where: { projectId, workflowType },
      order: { createdAt: 'DESC' },
    });
  }

  // Get workflow transition history
  async getWorkflowHistory(workflowInstanceId: string): Promise<WorkflowTransition[]> {
    return this.workflowTransitionRepository.find({
      where: { workflowInstanceId },
      order: { createdAt: 'ASC' },
    });
  }

  // Get available actions for current state
  async getAvailableActions(workflowInstanceId: string, userRole: string): Promise<any[]> {
    const instance = await this.getWorkflowInstance(workflowInstanceId);
    const workflow = this.getWorkflowDefinition(instance.workflowType);
    const context = JSON.parse(instance.contextData || '{}');

    const availableTransitions = workflow.transitions.filter(t => {
      // Check if transition is from current state or wildcard
      const matchesState = t.from === instance.currentState || t.from === '*';
      if (!matchesState) return false;

      // Check role authorization (if roles are specified)
      if (t.roles && !t.roles.includes(userRole)) return false;

      // Check condition (if specified)
      if (t.condition && !this.evaluateCondition(t.condition, context, workflow)) {
        return false;
      }

      return true;
    });

    return availableTransitions.map(t => ({
      action: t.action,
      toState: t.to,
      requiresRole: t.roles || [],
    }));
  }

  // Execute a transition
  async executeTransition(
    workflowInstanceId: string,
    action: string,
    performedBy: string,
    performedByRole: string,
    context: any = {},
    comments?: string,
  ): Promise<{ success: boolean; newState?: string; error?: string; workflowInstance?: WorkflowInstance; id?: string; workflowType?: string }> {
    const instance = await this.getWorkflowInstance(workflowInstanceId);
    const workflow = this.getWorkflowDefinition(instance.workflowType);

    // Merge existing context with new context
    const existingContext = JSON.parse(instance.contextData || '{}');
    const fullContext = {
      ...existingContext,
      ...context,
    };

    // Find matching transition
    const possibleTransitions = workflow.transitions.filter(
      t =>
        (t.from === instance.currentState || t.from === '*') &&
        t.action === action,
    );

    for (const transition of possibleTransitions) {
      // Role check
      if (transition.roles && !transition.roles.includes(performedByRole)) {
        continue;
      }

      // Condition check
      if (transition.condition && !this.evaluateCondition(transition.condition, fullContext, workflow)) {
        continue;
      }

      // Execute transition
      const previousState = instance.currentState;
      instance.previousState = previousState;
      instance.currentState = transition.to;
      instance.contextData = JSON.stringify(fullContext);
      instance.currentAssignee = this.getAssigneeForState(instance.workflowType, transition.to);

      // Check if workflow is completed or rejected
      if (transition.to === 'COMPLETED' || transition.to === 'INTAKE_COMPLETED') {
        instance.isCompleted = true;
        instance.completedAt = new Date();
      } else if (transition.to === 'REJECTED' || transition.to === 'INTAKE_CANCELLED') {
        instance.isRejected = true;
        instance.completedAt = new Date();
      }

      // Validate and persist resource allocations BEFORE saving workflow state
      // This ensures workflow state doesn't change if allocation validation fails
      if ((action === 'COMPLETE_ALLOCATION' || action === 'PROCEED_TO_HIRING') &&
          fullContext.allocatedResources?.length > 0 &&
          instance.projectId) {
        try {
          // Get the project database ID from the string projectId
          const projectDbId = await this.getProjectDbId(instance.projectId);

          // Create ResourceAllocation records for each allocated employee
          let successCount = 0;
          let failureCount = 0;
          const errors: string[] = [];

          for (const resource of fullContext.allocatedResources) {
            // Validate required fields
            if (!resource.employeeId || !resource.startDate || !resource.endDate) {
              const errorMsg = `Missing required fields for employee ${resource.employeeName || 'Unknown'}`;
              this.logger.warn(`${errorMsg} ${JSON.stringify(resource)}`);
              errors.push(errorMsg);
              failureCount++;
              continue;
            }

            try {
              await this.resourceAllocationsService.create({
                employeeId: resource.employeeId,
                projectId: projectDbId,
                allocationStartDate: new Date(resource.startDate),
                allocationEndDate: new Date(resource.endDate),
                allocationPercentage: resource.allocationPercentage || 100,
                role: resource.role || '',
                responsibilities: resource.responsibilities || '',
                isActive: true,
              });
              successCount++;
            } catch (createError) {
              const employeeName = resource.employeeName || `Employee ID ${resource.employeeId}`;
              const errorMsg = createError.response?.message || createError.message;
              this.logger.error(`Error creating allocation for ${employeeName}: ${errorMsg}`);
              errors.push(`${employeeName}: ${errorMsg}`);
              failureCount++;
            }
          }

          // If any allocations failed, throw an error with details
          // This will prevent the workflow state from being saved
          if (failureCount > 0) {
            throw new BadRequestException({
              message: `Failed to allocate ${failureCount} of ${fullContext.allocatedResources.length} resource(s)`,
              errors: errors,
              successCount: successCount,
              failureCount: failureCount,
            });
          }

          if (successCount > 0) {
            this.logger.log(`Successfully persisted ${successCount} resource allocation(s) for project ${instance.projectId}`);
          }
        } catch (error) {
          // If it's already a BadRequestException with our custom format, re-throw it
          if (error instanceof BadRequestException) {
            throw error;
          }

          this.logger.error(`Error persisting resource allocations: ${error.message}`);
          throw new BadRequestException(
            `Failed to allocate resources: ${error.message}`
          );
        }
      }

      // Only save workflow state if allocations succeeded (or no allocations needed)
      await this.workflowInstanceRepository.save(instance);

      // Log transition
      await this.logTransition(
        workflowInstanceId,
        previousState,
        transition.to,
        action,
        performedBy,
        performedByRole,
        true,
        JSON.stringify(context),
        comments,
      );

      // Return the updated workflow instance for audit logging
      return {
        success: true,
        newState: transition.to,
        workflowInstance: instance,
        id: instance.id,
        workflowType: instance.workflowType,
      };
    }

    // No valid transition found
    await this.logTransition(
      workflowInstanceId,
      instance.currentState,
      instance.currentState,
      action,
      performedBy,
      performedByRole,
      false,
      null,
      comments,
    );

    return {
      success: false,
      error: `No valid transition found for action '${action}' from state '${instance.currentState}' with role '${performedByRole}'`,
    };
  }

  // Evaluate a condition
  private evaluateCondition(conditionId: string, context: any, workflow: any): boolean {
    if (!conditionId || conditionId === 'true') return true;

    if (conditionId.startsWith('NOT ')) {
      return !this.evaluateCondition(conditionId.replace('NOT ', ''), context, workflow);
    }

    const condition = workflow.conditions?.find(c => c.id === conditionId);
    if (!condition) return false;

    try {
      // Create a safe evaluation function
      const evaluate = new Function(
        'intake',
        'resource',
        'offer',
        `return ${condition.expression}`,
      );
      return evaluate(context.intake || {}, context.resource || {}, context.offer || {});
    } catch (e) {
      this.logger.error(`Condition evaluation error [${conditionId}]: ${e.message}`);
      return false;
    }
  }

  /**
   * Calculate bench resource count dynamically based on intake requirements
   * This should be called before executing an APPROVE transition in resource workflow
   */
  async calculateBenchResourceCount(intakeData: {
    role?: string;
    skills?: string[];
    startDate?: Date;
    endDate?: Date;
    allocationPercentage?: number;
    primaryTechnology?: string;
  }): Promise<number> {
    try {
      if (!intakeData.startDate || !intakeData.endDate) {
        this.logger.warn('Start date and end date are required for bench resource calculation');
        return 0;
      }

      const benchCount = await this.resourceAllocationsService.getBenchResourceCount({
        requiredRole: intakeData.role,
        requiredSkills: intakeData.skills || [],
        startDate: intakeData.startDate,
        endDate: intakeData.endDate,
        allocationPercentageNeeded: intakeData.allocationPercentage || 100,
        primaryTechnology: intakeData.primaryTechnology,
      });

      return benchCount;
    } catch (error) {
      this.logger.error(`Error calculating bench resource count: ${error.message}`);
      return 0;
    }
  }

  /**
   * Get available bench resources with details
   */
  async getAvailableBenchResources(intakeData: {
    role?: string;
    skills?: string[];
    startDate?: Date;
    endDate?: Date;
    allocationPercentage?: number;
    primaryTechnology?: string;
  }) {
    try {
      if (!intakeData.startDate || !intakeData.endDate) {
        return [];
      }

      return await this.resourceAllocationsService.findBenchResources({
        requiredRole: intakeData.role,
        requiredSkills: intakeData.skills || [],
        startDate: intakeData.startDate,
        endDate: intakeData.endDate,
        allocationPercentageNeeded: intakeData.allocationPercentage || 100,
        primaryTechnology: intakeData.primaryTechnology,
      });
    } catch (error) {
      this.logger.error(`Error fetching bench resources: ${error.message}`);
      return [];
    }
  }

  // Get assignee role for a state
  private getAssigneeForState(workflowType: string, state: string): string {
    const workflow = this.getWorkflowDefinition(workflowType);

    // Find transitions that lead TO this state
    const incomingTransition = workflow.transitions.find(t => t.to === state);

    if (incomingTransition?.roles && incomingTransition.roles.length > 0) {
      return incomingTransition.roles[0];
    }

    // Default assignees based on state name patterns
    if (state.includes('DELIVERY')) return 'GLOBAL_DELIVERY_HEAD';
    if (state.includes('FINANCE')) return 'FINANCE_HEAD';
    if (state.includes('HR') || state.includes('HIRING')) return 'HR_HEAD';
    if (state.includes('RESOURCE') || state.includes('ALLOCATION')) return 'RESOURCE_MANAGER';
    if (state.includes('PROJECT') || state.includes('PLANNING')) return 'PROJECT_MANAGER';
    if (state.includes('TALENT') || state.includes('SOURCING')) return 'TALENT_ACQUISITION';
    if (state.includes('INTERVIEW')) return 'HIRING_MANAGER';
    if (state.includes('DRAFT')) return 'BUSINESS_OWNER';

    return 'SYSTEM';
  }

  // Log a transition
  private async logTransition(
    workflowInstanceId: string,
    fromState: string,
    toState: string,
    action: string,
    performedBy: string,
    performedByRole: string,
    success: boolean,
    metadata: string,
    comments: string,
  ): Promise<void> {
    const transition = this.workflowTransitionRepository.create({
      workflowInstanceId,
      fromState,
      toState,
      action,
      performedBy,
      performedByRole,
      success,
      metadata,
      comments,
      errorMessage: success ? null : 'Transition failed',
    });

    await this.workflowTransitionRepository.save(transition);
  }

  // Update workflow context data
  async updateContext(workflowInstanceId: string, contextUpdates: any): Promise<WorkflowInstance> {
    const instance = await this.getWorkflowInstance(workflowInstanceId);
    const existingContext = JSON.parse(instance.contextData || '{}');
    const newContext = {
      ...existingContext,
      ...contextUpdates,
    };

    instance.contextData = JSON.stringify(newContext);
    return this.workflowInstanceRepository.save(instance);
  }

  // Get workflow statistics
  async getWorkflowStats(workflowType?: string): Promise<any> {
    const query = this.workflowInstanceRepository.createQueryBuilder('workflow');

    if (workflowType) {
      query.where('workflow.workflowType = :workflowType', { workflowType });
    }

    const [total, completed, rejected, active] = await Promise.all([
      query.getCount(),
      query.clone().andWhere('workflow.isCompleted = :completed', { completed: true }).getCount(),
      query.clone().andWhere('workflow.isRejected = :rejected', { rejected: true }).getCount(),
      query.clone().andWhere('workflow.isCompleted = :completed AND workflow.isRejected = :rejected', {
        completed: false,
        rejected: false
      }).getCount(),
    ]);

    // Get state distribution
    const stateDistribution = await this.workflowInstanceRepository
      .createQueryBuilder('workflow')
      .select('workflow.currentState', 'state')
      .addSelect('COUNT(*)', 'count')
      .groupBy('workflow.currentState')
      .getRawMany();

    return {
      total,
      completed,
      rejected,
      active,
      stateDistribution,
    };
  }

  /**
   * Verify project exists and return its database ID
   */
  private async getProjectDbId(projectId: number): Promise<number> {
    const project = await this.projectRepository.findOne({
      where: { id: projectId },
    });

    if (!project) {
      throw new NotFoundException(`Project with ID ${projectId} not found`);
    }

    return project.id;
  }
}
