import { IsString, IsOptional, IsObject, IsEnum, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';

export enum WorkflowType {
  PROJECT_INTAKE = 'project-intake',
  RESOURCE_INTAKE = 'resource-intake',
}

export class CreateWorkflowDto {
  @IsEnum(WorkflowType)
  workflowType: WorkflowType;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  projectId?: number;

  @IsOptional()
  @IsString()
  parentWorkflowId?: string;

  @IsOptional()
  @IsString()
  initiatedBy?: string;

  @IsOptional()
  @IsObject()
  initialContext?: any;
}

export class ExecuteTransitionDto {
  @IsString()
  action: string;

  @IsString()
  performedBy: string;

  @IsString()
  performedByRole: string;

  @IsOptional()
  @IsObject()
  context?: any;

  @IsOptional()
  @IsString()
  comments?: string;
}

export class UpdateContextDto {
  @IsObject()
  contextUpdates: any;
}
