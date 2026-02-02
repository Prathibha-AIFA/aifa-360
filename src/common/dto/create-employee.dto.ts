import {
  IsString,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsInt,
  IsBoolean,
  IsDateString,
  Min,
  Max,
  Matches,
} from 'class-validator';

export class CreateEmployeeDto {
  @IsString()
  @IsNotEmpty()
  @Matches(/^AL/, { message: 'Employee ID must start with AL' })
  employeeId: string;

  // Personal Details
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @IsString()
  @IsOptional()
  lastName?: string;

  @IsDateString()
  @IsNotEmpty()
  dateOfBirth: string;

  @IsString()
  @IsNotEmpty()
  gender: string;

  @IsString()
  @IsNotEmpty()
  contactNumber: string;

  @IsString()
  @IsNotEmpty()
  presentAddress: string;

  @IsString()
  @IsNotEmpty()
  permanentAddress: string;

  @IsEmail()
  @IsNotEmpty()
  personalEmail: string;

  @IsString()
  @IsNotEmpty()
  education: string;

  @IsString()
  @IsNotEmpty()
  bloodGroup: string;

  // Professional Details
  @IsString()
  @IsNotEmpty()
  coreSkills: string;

  @IsString()
  @IsNotEmpty()
  primaryTechnology: string;

  @IsInt()
  @Min(0)
  @Max(50)
  experienceYears: number;

  @IsInt()
  @Min(0)
  @Max(11)
  experienceMonths: number;

  // Employment Details
  @IsDateString()
  @IsNotEmpty()
  dateOfJoining: string;

  @IsString()
  @IsNotEmpty()
  designation: string;

  @IsString()
  @IsNotEmpty()
  department: string;

  @IsEmail()
  @IsNotEmpty()
  companyEmail: string;

  @IsInt()
  @IsOptional()
  reportingToId?: number;

  @IsString()
  @IsOptional()
  throughOtherPartner?: string;

  @IsString()
  @IsNotEmpty()
  employeeLocation: string;

  @IsBoolean()
  isOffshore: boolean;

  @IsString()
  @IsNotEmpty()
  region: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
