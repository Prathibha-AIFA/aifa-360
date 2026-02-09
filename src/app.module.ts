// src/app.module.ts - Updated version
import { Module } from '@nestjs/common';
import { TypeOrmModule, TypeOrmModuleOptions } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { RolesModule } from './modules/roles/roles.module';
import { EmployeesModule } from './modules/employees/employees.module';
import { ProjectsModule } from './modules/projects/projects.module';
import { AuditModule } from './modules/audit/audit.module';
import { WorkflowModule } from './modules/workflow/workflow.module';
import { ResourceAllocationsModule } from './modules/resource-allocations/resource-allocations.module';
import { MasterDataModule } from './modules/master-data/master-data.module';
import { AuthModule } from './modules/auth/auth.module';
import { MyProfileModule } from './modules/my-profile/my-profile.module';
import { CostCentreModule } from './modules/cost_centre/costCentre.module';
import {
  ApprovalDomain,
  Permission,
  FunctionalRole,
  OperationalRole,
  User,
  Employee,
  Project,
  AuditLog,
  WorkflowInstance,
  WorkflowTransition,
  ResourceAllocation,
  MasterDataCategory,
  MasterDataValue,
  EmployeeSkill,
  EmployeeCertification,
  EmployeeDocument,
} from './common/entities';
import { costCentre } from './common/entities/costCentre.entity';

@Module({
  imports: [
    // Load environment variables
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    
    // Dynamic database configuration
    TypeOrmModule.forRoot({
      type: process.env.DB_TYPE as 'postgres' | 'sqlite',

      // PostgreSQL specific config
      ...(process.env.DB_TYPE === 'postgres' && {
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT) || 5432,
        username: process.env.DB_USERNAME || 'postgres',
        password: process.env.DB_PASSWORD || 'postgres',
        database: process.env.DB_DATABASE || 'roles_dev',
      }),

      // SQLite specific config
      ...(process.env.DB_TYPE === 'sqlite' && {
        database: process.env.DB_DATABASE || 'roles.db',
      }),

      entities: [
        ApprovalDomain,
        Permission,
        FunctionalRole,
        OperationalRole,
        User,
        Employee,
        Project,
        AuditLog,
        WorkflowInstance,
        WorkflowTransition,
        ResourceAllocation,
        MasterDataCategory,
        MasterDataValue,
        EmployeeSkill,
        EmployeeCertification,
        EmployeeDocument,
        costCentre
      ],

      synchronize: process.env.DB_SYNCHRONIZE === 'true',
      logging: process.env.DB_LOGGING === 'true',

      // PostgreSQL specific optimizations
      ...(process.env.DB_TYPE === 'postgres' && {
        ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
        extra: {
          max: 10, // connection pool size
          connectionTimeoutMillis: 5000,
        }
      }),
    } as TypeOrmModuleOptions),
    
    AuthModule,
    RolesModule,
    EmployeesModule,
    ProjectsModule,
    AuditModule,
    WorkflowModule,
    ResourceAllocationsModule,
    MasterDataModule,
    MyProfileModule,
    CostCentreModule
  ],
})
export class AppModule {}
