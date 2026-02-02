import { IsArray, IsOptional } from 'class-validator';

export class UpdateUserRolesDto {
  @IsArray()
  @IsOptional()
  operationalRoleIds?: number[];
}
