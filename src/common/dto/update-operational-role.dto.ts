import { IsString, IsArray, IsOptional, ArrayMinSize } from 'class-validator';

export class UpdateOperationalRoleDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsArray()
  @ArrayMinSize(1)
  @IsOptional()
  permissionCodes?: string[];
}
