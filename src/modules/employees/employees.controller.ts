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
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { EmployeesService } from './employees.service';
import { CreateEmployeeDto, UpdateEmployeeDto } from '../../common/dto';
import { EnhancedAuditInterceptor } from '../audit/enhanced-audit.interceptor';
import { BulkValidationPipe } from './bulk-validation.pipe';

// Multer configuration for file uploads
const photoStorage = diskStorage({
  destination: './uploads/employees/photos',
  filename: (req, file, callback) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = extname(file.originalname);
    callback(null, `photo-${uniqueSuffix}${ext}`);
  },
});

const resumeStorage = diskStorage({
  destination: './uploads/employees/resumes',
  filename: (req, file, callback) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = extname(file.originalname);
    callback(null, `resume-${uniqueSuffix}${ext}`);
  },
});

const imageFileFilter = (req, file, callback) => {
  if (!file.originalname.match(/\.(jpg|jpeg|png|gif)$/)) {
    return callback(
      new BadRequestException('Only image files are allowed!'),
      false,
    );
  }
  callback(null, true);
};

const documentFileFilter = (req, file, callback) => {
  if (!file.originalname.match(/\.(pdf|doc|docx)$/)) {
    return callback(
      new BadRequestException('Only PDF and DOC files are allowed!'),
      false,
    );
  }
  callback(null, true);
};

@Controller('api/employees')
@UseInterceptors(EnhancedAuditInterceptor)
export class EmployeesController {
  constructor(private readonly employeesService: EmployeesService) {}

  @Get()
  findAll() {
    return this.employeesService.findAll();
  }

  @Get(':id')
  findById(@Param('id', ParseIntPipe) id: number) {
    return this.employeesService.findById(id);
  }

  @Post('bulk')
  async bulkImport(
    @Body(new BulkValidationPipe())
    body: {
      employees: CreateEmployeeDto[];
      dtoErrors: Array<{ row: number; field: string; message: string }>;
    },
  ) {
    const { employees, dtoErrors } = body;

    if (dtoErrors.length > 0) {
      const invalidCount = new Set(dtoErrors.map((e) => e.row)).size;
      return {
        success: false,
        created: [],
        errors: dtoErrors,
        summary: {
          total: employees.length,
          valid: employees.length - invalidCount,
          invalid: invalidCount,
        },
      };
    }

    return this.employeesService.bulkValidateAndCreate(employees);
  }

  @Post()
  create(@Body() dto: CreateEmployeeDto) {
    return this.employeesService.create(dto);
  }

  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateEmployeeDto,
  ) {
    return this.employeesService.update(id, dto);
  }

  @Delete(':id')
  delete(@Param('id', ParseIntPipe) id: number) {
    return this.employeesService.delete(id);
  }

  @Post(':id/photo')
  @UseInterceptors(
    FileInterceptor('photo', {
      storage: photoStorage,
      fileFilter: imageFileFilter,
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    }),
  )
  async uploadPhoto(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }
    const photoPath = `/uploads/employees/photos/${file.filename}`;
    return this.employeesService.updatePhoto(id, photoPath);
  }

  @Post(':id/resume')
  @UseInterceptors(
    FileInterceptor('resume', {
      storage: resumeStorage,
      fileFilter: documentFileFilter,
      limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
    }),
  )
  async uploadResume(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }
    const resumePath = `/uploads/employees/resumes/${file.filename}`;
    return this.employeesService.updateResume(id, resumePath);
  }
}
