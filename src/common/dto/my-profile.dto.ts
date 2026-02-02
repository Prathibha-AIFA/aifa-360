import {
  IsString,
  IsOptional,
  IsEmail,
  IsInt,
  Min,
  Max,
  IsDateString,
  IsIn,
} from 'class-validator';

// ─── Profile ───

export class UpdateMyProfileDto {
  @IsOptional()
  @IsString()
  contactNumber?: string;

  @IsOptional()
  @IsString()
  presentAddress?: string;

  @IsOptional()
  @IsString()
  permanentAddress?: string;

  @IsOptional()
  @IsEmail()
  personalEmail?: string;

  @IsOptional()
  @IsString()
  education?: string;

  @IsOptional()
  @IsString()
  bloodGroup?: string;
}

// ─── Skills ───

export class CreateEmployeeSkillDto {
  @IsString()
  skillName: string;

  @IsString()
  category: string;

  @IsString()
  @IsIn(['Beginner', 'Intermediate', 'Advanced', 'Expert'])
  proficiencyLevel: string;

  @IsInt()
  @Min(0)
  @Max(50)
  yearsOfExperience: number;

  @IsOptional()
  @IsDateString()
  lastUsedDate?: string;
}

export class UpdateEmployeeSkillDto {
  @IsOptional()
  @IsString()
  skillName?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  @IsIn(['Beginner', 'Intermediate', 'Advanced', 'Expert'])
  proficiencyLevel?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(50)
  yearsOfExperience?: number;

  @IsOptional()
  @IsDateString()
  lastUsedDate?: string;
}

// ─── Certifications ───

export class CreateEmployeeCertificationDto {
  @IsString()
  certificationName: string;

  @IsString()
  issuingOrganization: string;

  @IsDateString()
  dateObtained: string;

  @IsOptional()
  @IsDateString()
  expiryDate?: string;

  @IsOptional()
  @IsString()
  credentialId?: string;

  @IsOptional()
  @IsString()
  credentialUrl?: string;
}

export class UpdateEmployeeCertificationDto {
  @IsOptional()
  @IsString()
  certificationName?: string;

  @IsOptional()
  @IsString()
  issuingOrganization?: string;

  @IsOptional()
  @IsDateString()
  dateObtained?: string;

  @IsOptional()
  @IsDateString()
  expiryDate?: string;

  @IsOptional()
  @IsString()
  credentialId?: string;

  @IsOptional()
  @IsString()
  credentialUrl?: string;

  @IsOptional()
  isActive?: boolean;
}
