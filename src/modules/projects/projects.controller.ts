import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  UseInterceptors,
} from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { EnhancedAuditInterceptor } from '../audit/enhanced-audit.interceptor';

@Controller('api/roles/projects')
@UseInterceptors(EnhancedAuditInterceptor)
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  findAll() {
    return this.projectsService.findAll();
  }

  @Get('next-id')
  getNextId() {
    return this.projectsService.generateNextProjectId();
  }

  @Get('technologies')
  getTechnologies() {
    return this.projectsService.getTechnologies();
  }

  @Get('categories')
  getCategories() {
    return this.projectsService.getCategories();
  }

  @Get('regions')
  getRegions() {
    return this.projectsService.getRegions();
  }

  @Get(':id')
  findById(@Param('id', ParseIntPipe) id: number) {
    return this.projectsService.findById(id);
  }

  @Post()
  create(@Body() projectData: any) {
    return this.projectsService.create(projectData);
  }

  @Put(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() projectData: any) {
    return this.projectsService.update(id, projectData);
  }

  @Delete(':id')
  delete(@Param('id', ParseIntPipe) id: number) {
    return this.projectsService.delete(id);
  }
}
