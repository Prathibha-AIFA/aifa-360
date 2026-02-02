import { Controller, Get, Query } from '@nestjs/common';
import { AuditService } from './audit.service';
import { AuditLogFilterDto } from '../../common/dto';

@Controller('api/audit')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  async findAll(@Query() filters: AuditLogFilterDto) {
    return this.auditService.findAll(filters);
  }

  @Get('export')
  async exportAll(@Query() filters: AuditLogFilterDto) {
    return this.auditService.findAllForExport(filters);
  }

  @Get('stats')
  async getStats() {
    return this.auditService.getStats();
  }

  @Get('users')
  async getUsers() {
    return this.auditService.getUniqueUsers();
  }

  @Get('entity-types')
  async getEntityTypes() {
    return this.auditService.getEntityTypes();
  }
}
