import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseInterceptors,
} from '@nestjs/common';
import { ResourceAllocationsService, BenchResourceCriteria } from './resource-allocations.service';
import { EnhancedAuditInterceptor } from '../audit/enhanced-audit.interceptor';

@Controller('api/resource-allocations')
@UseInterceptors(EnhancedAuditInterceptor)
export class ResourceAllocationsController {
  constructor(
    private readonly resourceAllocationsService: ResourceAllocationsService,
  ) {}

  @Get()
  async findAll() {
    return this.resourceAllocationsService.findAll();
  }

  @Get('statistics')
  async getStatistics() {
    return this.resourceAllocationsService.getAllocationStatistics();
  }

  @Get('statistics/trend')
  async getStatisticsTrend(@Query('months') months?: string) {
    const monthCount = months ? parseInt(months, 10) : 6;
    const safeMonths = Math.min(Math.max(monthCount || 6, 1), 24);
    return this.resourceAllocationsService.getAllocationTrend(safeMonths);
  }

  @Get('available')
  async getAvailableEmployees() {
    return this.resourceAllocationsService.getAvailableEmployees();
  }

  @Get('bench')
  async getFullBenchEmployees() {
    return this.resourceAllocationsService.getFullBenchEmployees();
  }

  @Get('bench/search')
  async findBenchResources(@Query() query: any) {
    const criteria: BenchResourceCriteria = {
      requiredRole: query.role,
      requiredSkills: query.skills ? query.skills.split(',') : [],
      startDate: new Date(query.startDate),
      endDate: new Date(query.endDate),
      allocationPercentageNeeded: query.allocationPercentage
        ? parseFloat(query.allocationPercentage)
        : 100,
      primaryTechnology: query.primaryTechnology,
    };

    return this.resourceAllocationsService.findBenchResources(criteria);
  }

  @Get('bench/count')
  async getBenchResourceCount(@Query() query: any) {
    const criteria: BenchResourceCriteria = {
      requiredRole: query.role,
      requiredSkills: query.skills ? query.skills.split(',') : [],
      startDate: new Date(query.startDate),
      endDate: new Date(query.endDate),
      allocationPercentageNeeded: query.allocationPercentage
        ? parseFloat(query.allocationPercentage)
        : 100,
      primaryTechnology: query.primaryTechnology,
    };

    const count = await this.resourceAllocationsService.getBenchResourceCount(
      criteria,
    );
    return { count };
  }

  @Get('employee/:employeeId')
  async findByEmployeeId(@Param('employeeId', ParseIntPipe) employeeId: number) {
    return this.resourceAllocationsService.findByEmployeeId(employeeId);
  }

  @Get('employee/:employeeId/summary')
  async getEmployeeAllocationSummary(
    @Param('employeeId', ParseIntPipe) employeeId: number,
  ) {
    return this.resourceAllocationsService.getEmployeeAllocationSummary(
      employeeId,
    );
  }

  @Get('project/:projectId')
  async findByProjectId(@Param('projectId', ParseIntPipe) projectId: number) {
    return this.resourceAllocationsService.findByProjectId(projectId);
  }

  @Get(':id')
  async findById(@Param('id', ParseIntPipe) id: number) {
    return this.resourceAllocationsService.findById(id);
  }

  @Post()
  async create(@Body() allocationData: any) {
    return this.resourceAllocationsService.create(allocationData);
  }

  @Post('bulk')
  async createBulk(@Body() allocationsData: any[]) {
    const results = [];
    for (const allocationData of allocationsData) {
      const result =
        await this.resourceAllocationsService.create(allocationData);
      results.push(result);
    }
    return results;
  }

  @Put(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() allocationData: any,
  ) {
    return this.resourceAllocationsService.update(id, allocationData);
  }

  @Put(':id/deactivate')
  async deactivate(@Param('id', ParseIntPipe) id: number) {
    return this.resourceAllocationsService.deactivate(id);
  }

  @Delete(':id')
  async delete(@Param('id', ParseIntPipe) id: number) {
    return this.resourceAllocationsService.delete(id);
  }

  @Post('check-overlap')
  async checkOverlap(@Body() data: any) {
    return this.resourceAllocationsService.checkAllocationOverlap(
      data.employeeId,
      new Date(data.startDate),
      new Date(data.endDate),
      data.allocationPercentage,
      data.excludeAllocationId,
    );
  }
}
