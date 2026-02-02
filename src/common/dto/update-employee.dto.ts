import {
  IsString,
  IsEmail,
  IsOptional,
  IsInt,
  IsBoolean,
  IsDateString,
  Min,
  Max,
  Matches,
} from 'class-validator';

export class UpdateEmployeeDto {
  @IsString()
  @IsOptional()
  @Matches(/^AL/, { message: 'Employee ID must start with AL' })
  employeeId?: string;

  // Personal Details
  @IsString()
  @IsOptional()
  firstName?: string;

  @IsString()
  @IsOptional()
  lastName?: string;

  @IsDateString()
  @IsOptional()
  dateOfBirth?: string;

  @IsString()
  @IsOptional()
  gender?: string;

  @IsString()
  @IsOptional()
  contactNumber?: string;

  @IsString()
  @IsOptional()
  presentAddress?: string;

  @IsString()
  @IsOptional()
  permanentAddress?: string;

  @IsEmail()
  @IsOptional()
  personalEmail?: string;

  @IsString()
  @IsOptional()
  education?: string;

  @IsString()
  @IsOptional()
  bloodGroup?: string;

  // Professional Details
  @IsString()
  @IsOptional()
  coreSkills?: string;

  @IsString()
  @IsOptional()
  primaryTechnology?: string;

  @IsInt()
  @Min(0)
  @Max(50)
  @IsOptional()
  experienceYears?: number;

  @IsInt()
  @Min(0)
  @Max(11)
  @IsOptional()
  experienceMonths?: number;

  // Employment Details
  @IsDateString()
  @IsOptional()
  dateOfJoining?: string;

  @IsString()
  @IsOptional()
  designation?: string;

  @IsString()
  @IsOptional()
  department?: string;

  @IsEmail()
  @IsOptional()
  companyEmail?: string;

  @IsInt()
  @IsOptional()
  reportingToId?: number;

  @IsString()
  @IsOptional()
  throughOtherPartner?: string;

  @IsString()
  @IsOptional()
  employeeLocation?: string;

  @IsBoolean()
  @IsOptional()
  isOffshore?: boolean;

  @IsString()
  @IsOptional()
  region?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
