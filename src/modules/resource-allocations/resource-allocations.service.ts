import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThanOrEqual, MoreThanOrEqual, Between } from 'typeorm';
import { ResourceAllocation } from '../../common/entities/resource-allocation.entity';
import { Employee } from '../../common/entities/employee.entity';
import { Project } from '../../common/entities/project.entity';

export interface BenchResourceCriteria {
  requiredRole?: string;
  requiredSkills?: string[];
  startDate: Date;
  endDate: Date;
  allocationPercentageNeeded?: number;
  primaryTechnology?: string;
}

export interface BenchResource {
  employee: Employee;
  availableCapacity: number;
  currentAllocations: ResourceAllocation[];
}

export interface AllocationTrendPoint {
  month: string;
  monthLabel: string;
  fullyAllocated: number;
  partiallyAllocated: number;
  bench: number;
  totalEmployees: number;
  utilizationRate: number;
}

@Injectable()
export class ResourceAllocationsService {
  constructor(
    @InjectRepository(ResourceAllocation)
    private allocationRepo: Repository<ResourceAllocation>,
    @InjectRepository(Employee)
    private employeeRepo: Repository<Employee>,
    @InjectRepository(Project)
    private projectRepo: Repository<Project>,
  ) {}

  async findAll() {
    return this.allocationRepo.find({
      relations: ['employee', 'project'],
      order: { createdAt: 'DESC' },
    });
  }

  async findById(id: number) {
    const allocation = await this.allocationRepo.findOne({
      where: { id },
      relations: ['employee', 'project'],
    });
    if (!allocation) {
      throw new NotFoundException(`Resource allocation with ID ${id} not found`);
    }
    return allocation;
  }

  async findByEmployeeId(employeeId: number) {
    return this.allocationRepo.find({
      where: { employeeId, isActive: true },
      relations: ['employee', 'project'],
      order: { allocationStartDate: 'DESC' },
    });
  }

  async findByProjectId(projectId: number) {
    return this.allocationRepo.find({
      where: { projectId, isActive: true },
      relations: ['employee', 'project'],
      order: { allocationStartDate: 'ASC' },
    });
  }

  async create(allocationData: Partial<ResourceAllocation>) {
    // Validate employee exists
    const employee = await this.employeeRepo.findOne({
      where: { id: allocationData.employeeId },
    });
    if (!employee) {
      throw new NotFoundException(
        `Employee with ID ${allocationData.employeeId} not found`,
      );
    }

    // Validate project exists
    const project = await this.projectRepo.findOne({
      where: { id: allocationData.projectId },
    });
    if (!project) {
      throw new NotFoundException(
        `Project with ID ${allocationData.projectId} not found`,
      );
    }

    // Check if allocation would exceed 100%
    const overlapCheck = await this.checkAllocationOverlap(
      allocationData.employeeId,
      allocationData.allocationStartDate,
      allocationData.allocationEndDate,
      allocationData.allocationPercentage || 100,
    );

    if (!overlapCheck.isValid) {
      throw new BadRequestException(
        `Allocation would exceed 100%. Current allocation during this period: ${overlapCheck.currentAllocation}%, Attempting to add: ${allocationData.allocationPercentage}%`,
      );
    }

    const allocation = this.allocationRepo.create(allocationData);
    return this.allocationRepo.save(allocation);
  }

  async update(id: number, allocationData: Partial<ResourceAllocation>) {
    const allocation = await this.findById(id);

    // If changing employee, dates, or percentage, check for overlap
    if (
      (allocationData.employeeId && allocationData.employeeId !== allocation.employeeId) ||
      allocationData.allocationStartDate ||
      allocationData.allocationEndDate ||
      allocationData.allocationPercentage
    ) {
      const employeeId = allocationData.employeeId || allocation.employeeId;
      const startDate = allocationData.allocationStartDate || allocation.allocationStartDate;
      const endDate = allocationData.allocationEndDate || allocation.allocationEndDate;
      const percentage = allocationData.allocationPercentage || allocation.allocationPercentage;

      const overlapCheck = await this.checkAllocationOverlap(
        employeeId,
        startDate,
        endDate,
        percentage,
        id, // Exclude current allocation from check
      );

      if (!overlapCheck.isValid) {
        throw new BadRequestException(
          `Allocation would exceed 100%. Current allocation during this period: ${overlapCheck.currentAllocation}%, Attempting to add: ${percentage}%`,
        );
      }
    }

    Object.assign(allocation, allocationData);
    return this.allocationRepo.save(allocation);
  }

  async delete(id: number) {
    const allocation = await this.findById(id);
    await this.allocationRepo.remove(allocation);
    return { message: 'Resource allocation deleted successfully' };
  }

  async deactivate(id: number) {
    const allocation = await this.findById(id);
    allocation.isActive = false;
    return this.allocationRepo.save(allocation);
  }

  /**
   * Check if a new allocation would cause the employee to be over-allocated
   */
  async checkAllocationOverlap(
    employeeId: number,
    startDate: Date,
    endDate: Date,
    allocationPercentage: number,
    excludeAllocationId?: number,
  ): Promise<{ isValid: boolean; currentAllocation: number }> {
    // Find all active allocations for this employee during the date range
    const query = this.allocationRepo
      .createQueryBuilder('ra')
      .where('ra.employeeId = :employeeId', { employeeId })
      .andWhere('ra.isActive = true')
      .andWhere(
        '(ra.allocationStartDate <= :endDate AND ra.allocationEndDate >= :startDate)',
        { startDate, endDate },
      );

    if (excludeAllocationId) {
      query.andWhere('ra.id != :excludeId', { excludeId: excludeAllocationId });
    }

    const overlappingAllocations = await query.getMany();

    // Calculate the maximum concurrent allocation percentage
    // For simplicity, we sum up all overlapping allocations
    // (A more complex implementation would check day-by-day)
    const maxAllocation = overlappingAllocations.reduce(
      (sum, alloc) => sum + Number(alloc.allocationPercentage),
      0,
    );

    return {
      isValid: maxAllocation + allocationPercentage <= 100,
      currentAllocation: maxAllocation,
    };
  }

  /**
   * Get the total allocation percentage for an employee on a specific date
   */
  async getEmployeeAllocationOnDate(
    employeeId: number,
    date: Date,
  ): Promise<number> {
    const allocations = await this.allocationRepo
      .createQueryBuilder('ra')
      .where('ra.employeeId = :employeeId', { employeeId })
      .andWhere('ra.isActive = true')
      .andWhere('ra.allocationStartDate <= :date', { date })
      .andWhere('ra.allocationEndDate >= :date', { date })
      .getMany();

    return allocations.reduce(
      (sum, alloc) => sum + Number(alloc.allocationPercentage),
      0,
    );
  }

  /**
   * Find bench resources (available employees) based on criteria
   */
  async findBenchResources(
    criteria: BenchResourceCriteria,
  ): Promise<BenchResource[]> {
    const allocationNeeded = criteria.allocationPercentageNeeded || 100;

    // Build employee query with filters
    const employeeQuery = this.employeeRepo
      .createQueryBuilder('e')
      .where('e.isActive = true');

    if (criteria.requiredRole) {
      employeeQuery.andWhere('e.role LIKE :role', {
        role: `%${criteria.requiredRole}%`,
      });
    }

    if (criteria.primaryTechnology) {
      employeeQuery.andWhere('e.primaryTechnology LIKE :tech', {
        tech: `%${criteria.primaryTechnology}%`,
      });
    }

    // Additional skill matching can be added here
    if (criteria.requiredSkills && criteria.requiredSkills.length > 0) {
      const skillConditions = criteria.requiredSkills.map(
        (skill, index) => `e.coreSkills LIKE :skill${index}`,
      );
      const skillParams = {};
      criteria.requiredSkills.forEach((skill, index) => {
        skillParams[`skill${index}`] = `%${skill}%`;
      });
      employeeQuery.andWhere(`(${skillConditions.join(' OR ')})`, skillParams);
    }

    const employees = await employeeQuery.getMany();

    const benchResources: BenchResource[] = [];

    for (const employee of employees) {
      // Get existing allocations during the required period
      const allocations = await this.allocationRepo
        .createQueryBuilder('ra')
        .leftJoinAndSelect('ra.project', 'project')
        .where('ra.employeeId = :empId', { empId: employee.id })
        .andWhere('ra.isActive = true')
        .andWhere(
          '(ra.allocationStartDate <= :endDate AND ra.allocationEndDate >= :startDate)',
          { startDate: criteria.startDate, endDate: criteria.endDate },
        )
        .getMany();

      // Calculate total allocated percentage
      const totalAllocated = allocations.reduce(
        (sum, alloc) => sum + Number(alloc.allocationPercentage),
        0,
      );

      // Check if employee has enough capacity
      const availableCapacity = 100 - totalAllocated;
      if (availableCapacity >= allocationNeeded) {
        benchResources.push({
          employee,
          availableCapacity,
          currentAllocations: allocations,
        });
      }
    }

    // Sort by available capacity (descending) - fully available first
    return benchResources.sort(
      (a, b) => b.availableCapacity - a.availableCapacity,
    );
  }

  /**
   * Get the count of available bench resources
   */
  async getBenchResourceCount(criteria: BenchResourceCriteria): Promise<number> {
    const benchResources = await this.findBenchResources(criteria);
    return benchResources.length;
  }

  /**
   * Get allocation summary for an employee
   */
  async getEmployeeAllocationSummary(employeeId: number) {
    const employee = await this.employeeRepo.findOne({
      where: { id: employeeId },
    });

    if (!employee) {
      throw new NotFoundException(`Employee with ID ${employeeId} not found`);
    }

    const activeAllocations = await this.allocationRepo.find({
      where: {
        employeeId,
        isActive: true,
      },
      relations: ['project'],
      order: { allocationStartDate: 'ASC' },
    });

    const today = new Date();
    const currentAllocations = activeAllocations.filter(
      (alloc) =>
        new Date(alloc.allocationStartDate) <= today &&
        new Date(alloc.allocationEndDate) >= today,
    );

    const currentAllocationPercentage = currentAllocations.reduce(
      (sum, alloc) => sum + Number(alloc.allocationPercentage),
      0,
    );

    const isBench = currentAllocationPercentage === 0;

    // Calculate bench age when employee is on bench
    let benchStartDate: string | null = null;
    let benchAgeDays: number | null = null;
    if (isBench) {
      const benchAge = await this.calculateBenchAge(
        employeeId,
        employee.dateOfJoining,
      );
      benchStartDate = benchAge.benchStartDate;
      benchAgeDays = benchAge.benchAgeDays;
    }

    return {
      employee,
      currentAllocationPercentage,
      availableCapacity: 100 - currentAllocationPercentage,
      isBench,
      isPartiallyAvailable: currentAllocationPercentage > 0 && currentAllocationPercentage < 100,
      isFullyAllocated: currentAllocationPercentage >= 100,
      currentAllocations,
      allActiveAllocations: activeAllocations,
      benchStartDate,
      benchAgeDays,
    };
  }

  /**
   * Get all employees with available capacity (< 100% allocation)
   * Returns employees along with their current allocation percentage and available capacity
   */
  async getAvailableEmployees(): Promise<
    {
      employee: Employee;
      currentAllocation: number;
      availableCapacity: number;
    }[]
  > {
    const allEmployees = await this.employeeRepo.find({
      where: { isActive: true },
    });

    const available: {
      employee: Employee;
      currentAllocation: number;
      availableCapacity: number;
    }[] = [];
    const today = new Date();

    for (const employee of allEmployees) {
      const allocation = await this.getEmployeeAllocationOnDate(
        employee.id,
        today,
      );
      if (allocation < 100) {
        available.push({
          employee,
          currentAllocation: allocation,
          availableCapacity: 100 - allocation,
        });
      }
    }

    // Sort: fully on bench first, then by available capacity descending
    return available.sort((a, b) => b.availableCapacity - a.availableCapacity);
  }

  /**
   * Calculate bench age for an employee based on their last allocation end date.
   * If no previous allocation exists, uses date of joining as the bench start.
   */
  private async calculateBenchAge(
    employeeId: number,
    dateOfJoining: Date,
  ): Promise<{ benchStartDate: string; benchAgeDays: number }> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Find the most recent completed allocation for this employee
    const lastAllocation = await this.allocationRepo
      .createQueryBuilder('ra')
      .where('ra.employeeId = :employeeId', { employeeId })
      .andWhere('ra.isActive = true')
      .andWhere('ra.allocationEndDate < :today', {
        today: today.toISOString().split('T')[0],
      })
      .orderBy('ra.allocationEndDate', 'DESC')
      .getOne();

    let benchStartDate: Date;
    if (lastAllocation) {
      // Bench started the day after the last allocation ended
      benchStartDate = new Date(lastAllocation.allocationEndDate);
      benchStartDate.setDate(benchStartDate.getDate() + 1);
    } else {
      // Never had an allocation — bench since joining
      benchStartDate = new Date(dateOfJoining);
    }

    const diffTime = today.getTime() - benchStartDate.getTime();
    const benchAgeDays = Math.max(
      0,
      Math.floor(diffTime / (1000 * 60 * 60 * 24)),
    );

    return {
      benchStartDate: benchStartDate.toISOString().split('T')[0],
      benchAgeDays,
    };
  }

  /**
   * Get all employees currently on bench (0% allocation)
   * Returns employee data enriched with benchStartDate and benchAgeDays
   */
  async getFullBenchEmployees(): Promise<any[]> {
    const allEmployees = await this.employeeRepo.find({
      where: { isActive: true },
    });

    const benchEmployees: any[] = [];
    const today = new Date();

    for (const employee of allEmployees) {
      const allocation = await this.getEmployeeAllocationOnDate(
        employee.id,
        today,
      );
      if (allocation === 0) {
        const benchAge = await this.calculateBenchAge(
          employee.id,
          employee.dateOfJoining,
        );
        benchEmployees.push({
          ...employee,
          benchStartDate: benchAge.benchStartDate,
          benchAgeDays: benchAge.benchAgeDays,
        });
      }
    }

    return benchEmployees;
  }

  /**
   * Get allocation statistics
   */
  async getAllocationStatistics() {
    const today = new Date();
    const allEmployees = await this.employeeRepo.find({
      where: { isActive: true },
    });

    let fullBench = 0;
    let partiallyAllocated = 0;
    let fullyAllocated = 0;

    for (const employee of allEmployees) {
      const allocation = await this.getEmployeeAllocationOnDate(
        employee.id,
        today,
      );
      if (allocation === 0) {
        fullBench++;
      } else if (allocation < 100) {
        partiallyAllocated++;
      } else {
        fullyAllocated++;
      }
    }

    return {
      totalEmployees: allEmployees.length,
      fullBench,
      partiallyAllocated,
      fullyAllocated,
      averageUtilization:
        allEmployees.length > 0
          ? ((fullyAllocated + partiallyAllocated * 0.5) / allEmployees.length) * 100
          : 0,
    };
  }

  /**
   * Get allocation trend over time (monthly data points)
   */
  async getAllocationTrend(months: number = 6): Promise<AllocationTrendPoint[]> {
    const today = new Date();
    const datePoints: { date: Date; month: string; monthLabel: string }[] = [];

    for (let i = months; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      datePoints.push({
        date: d,
        month: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
        monthLabel: d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      });
    }

    const totalEmployees = await this.employeeRepo.count({
      where: { isActive: true },
    });

    const trend: AllocationTrendPoint[] = [];

    for (const point of datePoints) {
      const results = await this.allocationRepo
        .createQueryBuilder('ra')
        .select('ra.employeeId', 'employeeId')
        .addSelect('SUM(ra.allocationPercentage)', 'totalAllocation')
        .where('ra.isActive = true')
        .andWhere('ra.allocationStartDate <= :date', { date: point.date })
        .andWhere('ra.allocationEndDate >= :date', { date: point.date })
        .groupBy('ra.employeeId')
        .getRawMany();

      let fullyAllocated = 0;
      let partiallyAllocated = 0;

      for (const row of results) {
        const total = parseFloat(row.totalAllocation) || 0;
        if (total >= 100) {
          fullyAllocated++;
        } else if (total > 0) {
          partiallyAllocated++;
        }
      }

      const bench = Math.max(0, totalEmployees - fullyAllocated - partiallyAllocated);
      const utilizationRate = totalEmployees > 0
        ? ((fullyAllocated + partiallyAllocated * 0.5) / totalEmployees) * 100
        : 0;

      trend.push({
        month: point.month,
        monthLabel: point.monthLabel,
        fullyAllocated,
        partiallyAllocated,
        bench,
        totalEmployees,
        utilizationRate: Math.round(utilizationRate * 10) / 10,
      });
    }

    return trend;
  }
}
