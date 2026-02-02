import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { Project } from '../../common/entities/project.entity';
import { MasterDataValue } from '../../common/entities/master-data.entity';
import { PROJECT_ID_PREFIX, PROJECT_ID_SEQ_PADDING } from '../../common/constants/id-format.constants';

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project)
    private projectRepo: Repository<Project>,
    @InjectRepository(MasterDataValue)
    private masterDataValueRepo: Repository<MasterDataValue>,
  ) {}

  async generateNextProjectId(): Promise<{ projectId: string }> {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const prefix = `${PROJECT_ID_PREFIX}-${year}${month}-`;

    // Find the highest sequence number for the current month
    const latestProject = await this.projectRepo.findOne({
      where: { projectId: Like(`${prefix}%`) },
      order: { projectId: 'DESC' },
    });

    let nextSeq = 1;
    if (latestProject) {
      const lastSeq = parseInt(latestProject.projectId.replace(prefix, ''), 10);
      if (!isNaN(lastSeq)) {
        nextSeq = lastSeq + 1;
      }
    }

    return { projectId: `${prefix}${String(nextSeq).padStart(PROJECT_ID_SEQ_PADDING, '0')}` };
  }

  async findAll() {
    return this.projectRepo.find({
      order: { createdAt: 'DESC' },
    });
  }

  async findById(id: number) {
    const project = await this.projectRepo.findOne({
      where: { id },
    });
    if (!project) {
      throw new NotFoundException(`Project with ID ${id} not found`);
    }
    return project;
  }

  async findByProjectId(projectId: string) {
    const project = await this.projectRepo.findOne({
      where: { projectId },
    });
    if (!project) {
      throw new NotFoundException(`Project with ID ${projectId} not found`);
    }
    return project;
  }

  async create(projectData: any) {
    // Check if projectId already exists
    const existing = await this.projectRepo.findOne({
      where: { projectId: projectData.projectId },
    });
    if (existing) {
      throw new BadRequestException(
        `Project with ID ${projectData.projectId} already exists`,
      );
    }

    // Convert empty strings to null for PostgreSQL compatibility
    if (projectData.projectStartDate === '') projectData.projectStartDate = null;
    if (projectData.projectEndDate === '') projectData.projectEndDate = null;
    if (projectData.teamSize === '') projectData.teamSize = null;
    if (projectData.budget === '') projectData.budget = null;

    const project = this.projectRepo.create(projectData);
    return this.projectRepo.save(project);
  }

  async update(id: number, projectData: any) {
    const project = await this.findById(id);

    // If projectId is being updated, check for duplicates
    if (projectData.projectId && projectData.projectId !== project.projectId) {
      const existing = await this.projectRepo.findOne({
        where: { projectId: projectData.projectId },
      });
      if (existing) {
        throw new BadRequestException(
          `Project with ID ${projectData.projectId} already exists`,
        );
      }
    }

    // Convert empty strings to null for PostgreSQL compatibility
    if (projectData.projectStartDate === '') projectData.projectStartDate = null;
    if (projectData.projectEndDate === '') projectData.projectEndDate = null;
    if (projectData.teamSize === '') projectData.teamSize = null;
    if (projectData.budget === '') projectData.budget = null;

    Object.assign(project, projectData);
    return this.projectRepo.save(project);
  }

  async delete(id: number) {
    const project = await this.findById(id);
    await this.projectRepo.remove(project);
    return { message: 'Project deleted successfully' };
  }

  // Helper methods for dropdown data - reads from master data tables
  async getTechnologies() {
    const values = await this.masterDataValueRepo.find({
      where: { categoryCode: 'PROJECT_TECHNOLOGY', isActive: true },
      order: { displayOrder: 'ASC', value: 'ASC' },
    });
    return values.map(v => v.value);
  }

  async getCategories() {
    const values = await this.masterDataValueRepo.find({
      where: { categoryCode: 'PROJECT_CATEGORY', isActive: true },
      order: { displayOrder: 'ASC', value: 'ASC' },
    });
    return values.map(v => v.value);
  }

  async getRegions() {
    const values = await this.masterDataValueRepo.find({
      where: { categoryCode: 'REGION', isActive: true },
      order: { displayOrder: 'ASC', value: 'ASC' },
    });
    return values.map(v => v.value);
  }
}
