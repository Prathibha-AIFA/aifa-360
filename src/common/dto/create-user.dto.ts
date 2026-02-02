import { IsString, IsEmail, IsOptional, IsArray } from 'class-validator';

export class CreateUserDto {
  @IsString()
  name: string;

  @IsEmail()
  email: string;

  @IsString()
  @IsOptional()
  functionalRoleCode?: string;

  @IsArray()
  @IsOptional()
  operationalRoleIds?: number[];
}
