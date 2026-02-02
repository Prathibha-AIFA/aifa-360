import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditLog } from '../../common/entities/audit-log.entity';
import { AuditService } from './audit.service';
import { AuditController } from './audit.controller';
import { EnhancedAuditInterceptor } from './enhanced-audit.interceptor';

@Module({
  imports: [TypeOrmModule.forFeature([AuditLog])],
  controllers: [AuditController],
  providers: [AuditService, EnhancedAuditInterceptor],
  exports: [AuditService, EnhancedAuditInterceptor],
})
export class AuditModule {}
