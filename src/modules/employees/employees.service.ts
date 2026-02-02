import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Employee } from '../../common/entities/employee.entity';
import { CreateEmployeeDto, UpdateEmployeeDto } from '../../common/dto';
import { MasterDataService } from '../master-data/master-data.service';

@Injectable()
export class EmployeesService {
  constructor(
    @InjectRepository(Employee)
    private employeeRepo: Repository<Employee>,
    private masterDataService: MasterDataService,
  ) {}

  async findAll() {
    return this.employeeRepo.find({
      order: { createdAt: 'DESC' },
      relations: ['reportingTo'],
    });
  }

  async findById(id: number) {
    const employee = await this.employeeRepo.findOne({
      where: { id },
      relations: ['reportingTo'],
    });
    if (!employee) {
      throw new NotFoundException(`Employee with ID ${id} not found`);
    }
    return employee;
  }

  async findByEmployeeId(employeeId: string) {
    const employee = await this.employeeRepo.findOne({
      where: { employeeId },
      relations: ['reportingTo'],
    });
    if (!employee) {
      throw new NotFoundException(`Employee with ID ${employeeId} not found`);
    }
    return employee;
  }

  async create(dto: CreateEmployeeDto) {
    // Check if employeeId already exists
    const existing = await this.employeeRepo.findOne({
      where: { employeeId: dto.employeeId },
    });
    if (existing) {
      throw new BadRequestException(
        `Employee ID ${dto.employeeId} already exists`,
      );
    }

    // Check if company email already exists
    const existingEmail = await this.employeeRepo.findOne({
      where: { companyEmail: dto.companyEmail },
    });
    if (existingEmail) {
      throw new BadRequestException(
        `Company email ${dto.companyEmail} already exists`,
      );
    }

    // Validate reporting manager exists if provided
    if (dto.reportingToId) {
      await this.findById(dto.reportingToId);
    }

    const employee = this.employeeRepo.create(dto);
    return this.employeeRepo.save(employee);
  }

  async update(id: number, dto: UpdateEmployeeDto) {
    const employee = await this.findById(id);

    // Check employeeId uniqueness if being updated
    if (dto.employeeId && dto.employeeId !== employee.employeeId) {
      const existing = await this.employeeRepo.findOne({
        where: { employeeId: dto.employeeId },
      });
      if (existing) {
        throw new BadRequestException(
          `Employee ID ${dto.employeeId} already exists`,
        );
      }
    }

    // Check company email uniqueness if being updated
    if (dto.companyEmail && dto.companyEmail !== employee.companyEmail) {
      const existingEmail = await this.employeeRepo.findOne({
        where: { companyEmail: dto.companyEmail },
      });
      if (existingEmail) {
        throw new BadRequestException(
          `Company email ${dto.companyEmail} already exists`,
        );
      }
    }

    // Validate reporting manager exists if provided
    if (dto.reportingToId !== undefined) {
      if (dto.reportingToId === id) {
        throw new BadRequestException(
          'Employee cannot report to themselves',
        );
      }
      if (dto.reportingToId) {
        await this.findById(dto.reportingToId);
      }
    }

    Object.assign(employee, dto);
    return this.employeeRepo.save(employee);
  }

  async delete(id: number) {
    const employee = await this.findById(id);

    // Check if any employees report to this employee
    const subordinates = await this.employeeRepo.count({
      where: { reportingToId: id },
    });
    if (subordinates > 0) {
      throw new BadRequestException(
        `Cannot delete employee. ${subordinates} employee(s) report to this person.`,
      );
    }

    await this.employeeRepo.remove(employee);
    return { message: 'Employee deleted successfully' };
  }

  async updatePhoto(id: number, photoPath: string) {
    const employee = await this.findById(id);
    employee.photoPath = photoPath;
    return this.employeeRepo.save(employee);
  }

  async updateResume(id: number, resumePath: string) {
    const employee = await this.findById(id);
    employee.resumePath = resumePath;
    return this.employeeRepo.save(employee);
  }

  async bulkValidateAndCreate(dtos: CreateEmployeeDto[]): Promise<{
    success: boolean;
    created: Employee[];
    errors: Array<{ row: number; field: string; message: string }>;
    summary: { total: number; valid: number; invalid: number };
  }> {
    const errors: Array<{ row: number; field: string; message: string }> = [];

    // Load master-data values for validation
    const masterDataMap: Record<string, Set<string>> = {};
    const categories = [
      { key: 'gender', code: 'GENDER' },
      { key: 'department', code: 'DEPARTMENT' },
      { key: 'designation', code: 'DESIGNATION' },
      { key: 'employeeLocation', code: 'EMPLOYEE_LOCATION' },
      { key: 'region', code: 'REGION' },
      { key: 'primaryTechnology', code: 'PRIMARY_TECHNOLOGY' },
      { key: 'education', code: 'EDUCATION_LEVEL' },
      { key: 'bloodGroup', code: 'BLOOD_GROUP' },
      { key: 'throughOtherPartner', code: 'PARTNER_COMPANY' },
    ];

    for (const cat of categories) {
      try {
        const values = await this.masterDataService.findValuesByCategory(
          cat.code,
        );
        masterDataMap[cat.key] = new Set(values.map((v) => v.value));
      } catch {
        // Category may not exist yet — skip validation for it
        masterDataMap[cat.key] = null;
      }
    }

    // Load existing employees for uniqueness checks
    const allEmployees = await this.employeeRepo.find({
      select: ['id', 'employeeId', 'companyEmail'],
    });
    const existingEmployeeIds = new Set(allEmployees.map((e) => e.employeeId));
    const existingEmails = new Set(
      allEmployees.map((e) => e.companyEmail.toLowerCase()),
    );

    // Track within-batch duplicates
    const batchEmployeeIds = new Set<string>();
    const batchEmails = new Set<string>();

    for (let i = 0; i < dtos.length; i++) {
      const dto = dtos[i];
      const rowNum = i + 2; // Excel row (header is row 1)

      // Uniqueness: employeeId vs DB
      if (dto.employeeId && existingEmployeeIds.has(dto.employeeId)) {
        errors.push({
          row: rowNum,
          field: 'employeeId',
          message: `Employee ID '${dto.employeeId}' already exists in database`,
        });
      }
      // Uniqueness: employeeId within batch
      if (dto.employeeId && batchEmployeeIds.has(dto.employeeId)) {
        errors.push({
          row: rowNum,
          field: 'employeeId',
          message: `Duplicate Employee ID '${dto.employeeId}' within this import`,
        });
      }
      if (dto.employeeId) batchEmployeeIds.add(dto.employeeId);

      // Uniqueness: companyEmail vs DB
      if (
        dto.companyEmail &&
        existingEmails.has(dto.companyEmail.toLowerCase())
      ) {
        errors.push({
          row: rowNum,
          field: 'companyEmail',
          message: `Company email '${dto.companyEmail}' already exists in database`,
        });
      }
      // Uniqueness: companyEmail within batch
      if (
        dto.companyEmail &&
        batchEmails.has(dto.companyEmail.toLowerCase())
      ) {
        errors.push({
          row: rowNum,
          field: 'companyEmail',
          message: `Duplicate company email '${dto.companyEmail}' within this import`,
        });
      }
      if (dto.companyEmail) batchEmails.add(dto.companyEmail.toLowerCase());

      // Master-data validations
      const fieldsToValidate = [
        { field: 'gender', value: dto.gender, label: 'Gender' },
        { field: 'department', value: dto.department, label: 'Department' },
        { field: 'designation', value: dto.designation, label: 'Designation' },
        {
          field: 'employeeLocation',
          value: dto.employeeLocation,
          label: 'Employee Location',
        },
        { field: 'region', value: dto.region, label: 'Region' },
        {
          field: 'primaryTechnology',
          value: dto.primaryTechnology,
          label: 'Primary Technology',
        },
        { field: 'education', value: dto.education, label: 'Education' },
        { field: 'bloodGroup', value: dto.bloodGroup, label: 'Blood Group' },
      ];

      for (const check of fieldsToValidate) {
        const validSet = masterDataMap[check.field];
        if (validSet && check.value && !validSet.has(check.value)) {
          errors.push({
            row: rowNum,
            field: check.field,
            message: `Invalid ${check.label} '${check.value}'. Valid values: ${[...validSet].join(', ')}`,
          });
        }
      }

      // Optional field: throughOtherPartner
      if (dto.throughOtherPartner) {
        const partnerSet = masterDataMap['throughOtherPartner'];
        if (partnerSet && !partnerSet.has(dto.throughOtherPartner)) {
          errors.push({
            row: rowNum,
            field: 'throughOtherPartner',
            message: `Invalid partner '${dto.throughOtherPartner}'. Valid values: ${[...partnerSet].join(', ')}`,
          });
        }
      }

      // Reporting manager validation
      if (dto.reportingToId) {
        const managerExists = allEmployees.some(
          (e) => e.id === dto.reportingToId,
        );
        if (!managerExists) {
          errors.push({
            row: rowNum,
            field: 'reportingToId',
            message: `Reporting manager with ID ${dto.reportingToId} not found`,
          });
        }
      }
    }

    const invalidRows = new Set(errors.map((e) => e.row));
    const summary = {
      total: dtos.length,
      valid: dtos.length - invalidRows.size,
      invalid: invalidRows.size,
    };

    // If any errors, return without saving
    if (errors.length > 0) {
      return { success: false, created: [], errors, summary };
    }

    // Atomic save using transaction
    const created = await this.employeeRepo.manager.transaction(
      async (manager) => {
        const entities = dtos.map((dto) => manager.create(Employee, dto));
        return manager.save(entities);
      },
    );

    return { success: true, created, errors: [], summary };
  }
}
