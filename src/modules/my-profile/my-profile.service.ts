import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import { User, Employee, EmployeeSkill, EmployeeCertification, EmployeeDocument } from '../../common/entities';
import {
  UpdateMyProfileDto,
  CreateEmployeeSkillDto,
  UpdateEmployeeSkillDto,
  CreateEmployeeCertificationDto,
  UpdateEmployeeCertificationDto,
} from '../../common/dto';
import { Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class MyProfileService {
  private readonly logger = new Logger(MyProfileService.name);
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Employee)
    private readonly employeeRepo: Repository<Employee>,
    @InjectRepository(EmployeeSkill)
    private readonly skillRepo: Repository<EmployeeSkill>,
    @InjectRepository(EmployeeCertification)
    private readonly certRepo: Repository<EmployeeCertification>,
    @InjectRepository(EmployeeDocument)
    private readonly docRepo: Repository<EmployeeDocument>,
  ) {}

  /**
   * Resolves the Azure AD OID to an employee ID.
   * If the user doesn't have an employeeId linked yet, tries to match
   * by email and links them automatically.
   */
  async getEmployeeIdFromOid(oid: string): Promise<number> {
    this.logger.log(`Resolving employee for OID: ${oid}`);
    const user = await this.userRepo.findOne({ where: { azureAdOid: oid } });
    if (!user) {
      this.logger.warn(`No user found for OID: ${oid}`);
      throw new UnauthorizedException('User not found');
    }

    this.logger.log(`Found user: ${user.email}, employeeId: ${user.employeeId || 'null'}`);

    // Already linked
    if (user.employeeId) {
      return user.employeeId;
    }

    // Try to link by matching user email to employee companyEmail (case-insensitive)
    const employee = await this.employeeRepo.findOne({
      where: { companyEmail: ILike(user.email), isActive: true },
    });
    if (employee) {
      this.logger.log(`Linked user ${user.email} to employee ${employee.id} (${employee.companyEmail})`);
      user.employeeId = employee.id;
      await this.userRepo.save(user);
      return employee.id;
    }

    this.logger.warn(`No employee record with companyEmail matching "${user.email}"`);
    throw new BadRequestException(
      'No employee record linked to this user account. Please contact your administrator to create your employee record.',
    );
  }

  // ─── Profile ───

  async getProfile(employeeId: number) {
    const employee = await this.employeeRepo.findOne({
      where: { id: employeeId },
      relations: ['reportingTo'],
    });
    if (!employee) {
      throw new NotFoundException('Employee record not found');
    }
    return employee;
  }

  async updateProfile(employeeId: number, dto: UpdateMyProfileDto) {
    const employee = await this.getProfile(employeeId);
    // Only allow updating the permitted fields
    if (dto.contactNumber !== undefined) employee.contactNumber = dto.contactNumber;
    if (dto.presentAddress !== undefined) employee.presentAddress = dto.presentAddress;
    if (dto.permanentAddress !== undefined) employee.permanentAddress = dto.permanentAddress;
    if (dto.personalEmail !== undefined) employee.personalEmail = dto.personalEmail;
    if (dto.education !== undefined) employee.education = dto.education;
    if (dto.bloodGroup !== undefined) employee.bloodGroup = dto.bloodGroup;
    return this.employeeRepo.save(employee);
  }

  async updatePhoto(employeeId: number, photoPath: string) {
    const employee = await this.getProfile(employeeId);
    employee.photoPath = photoPath;
    return this.employeeRepo.save(employee);
  }

  // ─── Skills ───

  async getSkills(employeeId: number) {
    return this.skillRepo.find({
      where: { employeeId },
      order: { category: 'ASC', skillName: 'ASC' },
    });
  }

  async createSkill(employeeId: number, dto: CreateEmployeeSkillDto) {
    const skill = this.skillRepo.create({ ...dto, employeeId });
    return this.skillRepo.save(skill);
  }

  async updateSkill(employeeId: number, skillId: number, dto: UpdateEmployeeSkillDto) {
    const skill = await this.skillRepo.findOne({
      where: { id: skillId, employeeId },
    });
    if (!skill) {
      throw new NotFoundException('Skill not found');
    }
    Object.assign(skill, dto);
    return this.skillRepo.save(skill);
  }

  async deleteSkill(employeeId: number, skillId: number) {
    const skill = await this.skillRepo.findOne({
      where: { id: skillId, employeeId },
    });
    if (!skill) {
      throw new NotFoundException('Skill not found');
    }
    await this.skillRepo.remove(skill);
    return { message: 'Skill deleted successfully' };
  }

  // ─── Certifications ───

  async getCertifications(employeeId: number) {
    return this.certRepo.find({
      where: { employeeId },
      order: { dateObtained: 'DESC' },
    });
  }

  async createCertification(employeeId: number, dto: CreateEmployeeCertificationDto) {
    const cert = this.certRepo.create({ ...dto, employeeId });
    return this.certRepo.save(cert);
  }

  async updateCertification(
    employeeId: number,
    certId: number,
    dto: UpdateEmployeeCertificationDto,
  ) {
    const cert = await this.certRepo.findOne({
      where: { id: certId, employeeId },
    });
    if (!cert) {
      throw new NotFoundException('Certification not found');
    }
    Object.assign(cert, dto);
    return this.certRepo.save(cert);
  }

  async deleteCertification(employeeId: number, certId: number) {
    const cert = await this.certRepo.findOne({
      where: { id: certId, employeeId },
    });
    if (!cert) {
      throw new NotFoundException('Certification not found');
    }
    await this.certRepo.remove(cert);
    return { message: 'Certification deleted successfully' };
  }

  // ─── Documents ───

  async getDocuments(employeeId: number) {
    return this.docRepo.find({
      where: { employeeId },
      order: { createdAt: 'DESC' },
    });
  }

  async uploadDocument(
    employeeId: number,
    documentType: string,
    file: Express.Multer.File,
  ) {
    const doc = this.docRepo.create({
      employeeId,
      documentType,
      fileName: file.originalname,
      filePath: `/uploads/employees/documents/${file.filename}`,
      fileSize: file.size,
    });
    return this.docRepo.save(doc);
  }

  async deleteDocument(employeeId: number, docId: number) {
    const doc = await this.docRepo.findOne({
      where: { id: docId, employeeId },
    });
    if (!doc) {
      throw new NotFoundException('Document not found');
    }

    // Remove file from disk
    try {
      const fullPath = path.join(process.cwd(), doc.filePath);
      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
      }
    } catch {
      // File may already be deleted; proceed with DB removal
    }

    await this.docRepo.remove(doc);
    return { message: 'Document deleted successfully' };
  }
}
