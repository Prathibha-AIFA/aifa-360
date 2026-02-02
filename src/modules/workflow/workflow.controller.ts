import { Controller, Get, Post, Body, Param, Query, Put, ParseIntPipe, UseInterceptors } from '@nestjs/common';
import { WorkflowService } from './workflow.service';
import { CreateWorkflowDto, ExecuteTransitionDto, UpdateContextDto } from '../../common/dto/workflow.dto';
import { EnhancedAuditInterceptor } from '../audit/enhanced-audit.interceptor';

@Controller('api/workflow')
@UseInterceptors(EnhancedAuditInterceptor)
export class WorkflowController {
  constructor(private readonly workflowService: WorkflowService) {}

  // Create a new workflow instance
  @Post()
  async createWorkflow(@Body() createDto: CreateWorkflowDto) {
    return this.workflowService.createWorkflow(
      createDto.workflowType,
      createDto.projectId,
      createDto.parentWorkflowId,
      createDto.initiatedBy,
      createDto.initialContext || {},
    );
  }

  // Get workflow instance by ID
  @Get(':id')
  async getWorkflow(@Param('id') id: string) {
    return this.workflowService.getWorkflowInstance(id);
  }

  // Get workflows by project ID
  @Get('project/:projectId')
  async getWorkflowsByProject(@Param('projectId', ParseIntPipe) projectId: number) {
    return this.workflowService.getWorkflowsByProject(projectId);
  }

  // Get workflow transition history
  @Get(':id/history')
  async getWorkflowHistory(@Param('id') id: string) {
    return this.workflowService.getWorkflowHistory(id);
  }

  // Get available actions for current state
  @Get(':id/available-actions')
  async getAvailableActions(
    @Param('id') id: string,
    @Query('role') role: string,
  ) {
    return this.workflowService.getAvailableActions(id, role);
  }

  // Execute a transition
  @Post(':id/transition')
  async executeTransition(
    @Param('id') id: string,
    @Body() transitionDto: ExecuteTransitionDto,
  ) {
    return this.workflowService.executeTransition(
      id,
      transitionDto.action,
      transitionDto.performedBy,
      transitionDto.performedByRole,
      transitionDto.context || {},
      transitionDto.comments,
    );
  }

  // Update workflow context
  @Put(':id/context')
  async updateContext(
    @Param('id') id: string,
    @Body() updateDto: UpdateContextDto,
  ) {
    return this.workflowService.updateContext(id, updateDto.contextUpdates);
  }

  // Get workflow statistics
  @Get('stats/summary')
  async getWorkflowStats(@Query('type') type?: string) {
    return this.workflowService.getWorkflowStats(type);
  }

  // Create a resource intake workflow
  @Post('resource-intake')
  async createResourceIntake(@Body() createDto: any) {
    return this.workflowService.createWorkflow(
      'resource-intake',
      createDto.projectId,
      null,
      createDto.initiatedBy,
      createDto.context || {},
    );
  }

  // Get all resource intake workflows for a project
  @Get('resource-intake/project/:projectId')
  async getResourceIntakesByProject(@Param('projectId', ParseIntPipe) projectId: number) {
    return this.workflowService.getWorkflowsByProjectAndType(projectId, 'resource-intake');
  }
}
