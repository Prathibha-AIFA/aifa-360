import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User, Employee, EmployeeSkill, EmployeeCertification, EmployeeDocument } from '../../common/entities';
import { MyProfileService } from './my-profile.service';
import { MyProfileController } from './my-profile.controller';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Employee, EmployeeSkill, EmployeeCertification, EmployeeDocument]),
    AuditModule,
  ],
  controllers: [MyProfileController],
  providers: [MyProfileService],
  exports: [MyProfileService],
})
export class MyProfileModule {}
