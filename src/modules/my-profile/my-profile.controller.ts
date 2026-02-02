import {
  Controller,
  Get,
  Put,
  Post,
  Delete,
  Body,
  Param,
  Req,
  ParseIntPipe,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { MyProfileService } from './my-profile.service';
import {
  UpdateMyProfileDto,
  CreateEmployeeSkillDto,
  UpdateEmployeeSkillDto,
  CreateEmployeeCertificationDto,
  UpdateEmployeeCertificationDto,
} from '../../common/dto';
import { EnhancedAuditInterceptor } from '../audit/enhanced-audit.interceptor';

// Multer storage configurations
const photoStorage = diskStorage({
  destination: './uploads/employees/photos',
  filename: (req, file, callback) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = extname(file.originalname);
    callback(null, `photo-${uniqueSuffix}${ext}`);
  },
});

const documentStorage = diskStorage({
  destination: './uploads/employees/documents',
  filename: (req, file, callback) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = extname(file.originalname);
    callback(null, `doc-${uniqueSuffix}${ext}`);
  },
});

const imageFileFilter = (req, file, callback) => {
  if (!file.originalname.match(/\.(jpg|jpeg|png|gif)$/i)) {
    return callback(new BadRequestException('Only image files are allowed!'), false);
  }
  callback(null, true);
};

const documentFileFilter = (req, file, callback) => {
  if (!file.originalname.match(/\.(pdf|doc|docx|jpg|jpeg|png)$/i)) {
    return callback(
      new BadRequestException('Only PDF, DOC, DOCX, and image files are allowed!'),
      false,
    );
  }
  callback(null, true);
};

@Controller('api/my-profile')
@UseInterceptors(EnhancedAuditInterceptor)
export class MyProfileController {
  constructor(private readonly myProfileService: MyProfileService) {}

  /**
   * Helper to extract employeeId from the authenticated request.
   * req.user is set by the Azure AD guard: { oid, email, name, roles }
   */
  private async getEmployeeId(req: any): Promise<number> {
    return this.myProfileService.getEmployeeIdFromOid(req.user.oid);
  }

  // ─── Profile ───

  @Get()
  async getProfile(@Req() req: any) {
    const employeeId = await this.getEmployeeId(req);
    return this.myProfileService.getProfile(employeeId);
  }

  @Put()
  async updateProfile(@Req() req: any, @Body() dto: UpdateMyProfileDto) {
    const employeeId = await this.getEmployeeId(req);
    return this.myProfileService.updateProfile(employeeId, dto);
  }

  @Post('photo')
  @UseInterceptors(
    FileInterceptor('photo', {
      storage: photoStorage,
      fileFilter: imageFileFilter,
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    }),
  )
  async uploadPhoto(@Req() req: any, @UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }
    const employeeId = await this.getEmployeeId(req);
    const photoPath = `/uploads/employees/photos/${file.filename}`;
    return this.myProfileService.updatePhoto(employeeId, photoPath);
  }

  // ─── Skills ───

  @Get('skills')
  async getSkills(@Req() req: any) {
    const employeeId = await this.getEmployeeId(req);
    return this.myProfileService.getSkills(employeeId);
  }

  @Post('skills')
  async createSkill(@Req() req: any, @Body() dto: CreateEmployeeSkillDto) {
    const employeeId = await this.getEmployeeId(req);
    return this.myProfileService.createSkill(employeeId, dto);
  }

  @Put('skills/:id')
  async updateSkill(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateEmployeeSkillDto,
  ) {
    const employeeId = await this.getEmployeeId(req);
    return this.myProfileService.updateSkill(employeeId, id, dto);
  }

  @Delete('skills/:id')
  async deleteSkill(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    const employeeId = await this.getEmployeeId(req);
    return this.myProfileService.deleteSkill(employeeId, id);
  }

  // ─── Certifications ───

  @Get('certifications')
  async getCertifications(@Req() req: any) {
    const employeeId = await this.getEmployeeId(req);
    return this.myProfileService.getCertifications(employeeId);
  }

  @Post('certifications')
  async createCertification(
    @Req() req: any,
    @Body() dto: CreateEmployeeCertificationDto,
  ) {
    const employeeId = await this.getEmployeeId(req);
    return this.myProfileService.createCertification(employeeId, dto);
  }

  @Put('certifications/:id')
  async updateCertification(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateEmployeeCertificationDto,
  ) {
    const employeeId = await this.getEmployeeId(req);
    return this.myProfileService.updateCertification(employeeId, id, dto);
  }

  @Delete('certifications/:id')
  async deleteCertification(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    const employeeId = await this.getEmployeeId(req);
    return this.myProfileService.deleteCertification(employeeId, id);
  }

  // ─── Documents ───

  @Get('documents')
  async getDocuments(@Req() req: any) {
    const employeeId = await this.getEmployeeId(req);
    return this.myProfileService.getDocuments(employeeId);
  }

  @Post('documents')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: documentStorage,
      fileFilter: documentFileFilter,
      limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
    }),
  )
  async uploadDocument(
    @Req() req: any,
    @UploadedFile() file: Express.Multer.File,
    @Body('documentType') documentType: string,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }
    if (!documentType) {
      throw new BadRequestException('Document type is required');
    }
    const employeeId = await this.getEmployeeId(req);
    return this.myProfileService.uploadDocument(employeeId, documentType, file);
  }

  @Delete('documents/:id')
  async deleteDocument(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    const employeeId = await this.getEmployeeId(req);
    return this.myProfileService.deleteDocument(employeeId, id);
  }
}
