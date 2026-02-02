import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WorkflowController } from './workflow.controller';
import { WorkflowService } from './workflow.service';
import { WorkflowInstance } from '../../common/entities/workflow-instance.entity';
import { WorkflowTransition } from '../../common/entities/workflow-transition.entity';
import { Project } from '../../common/entities/project.entity';
import { ResourceAllocationsModule } from '../resource-allocations/resource-allocations.module';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([WorkflowInstance, WorkflowTransition, Project]),
    forwardRef(() => ResourceAllocationsModule),
    AuditModule,
  ],
  controllers: [WorkflowController],
  providers: [WorkflowService],
  exports: [WorkflowService],
})
export class WorkflowModule {}
