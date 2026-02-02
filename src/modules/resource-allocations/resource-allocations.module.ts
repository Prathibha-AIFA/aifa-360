import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ResourceAllocationsController } from './resource-allocations.controller';
import { ResourceAllocationsService } from './resource-allocations.service';
import { ResourceAllocation } from '../../common/entities/resource-allocation.entity';
import { Employee } from '../../common/entities/employee.entity';
import { Project } from '../../common/entities/project.entity';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([ResourceAllocation, Employee, Project]),
    AuditModule,
  ],
  controllers: [ResourceAllocationsController],
  providers: [ResourceAllocationsService],
  exports: [ResourceAllocationsService],
})
export class ResourceAllocationsModule {}
