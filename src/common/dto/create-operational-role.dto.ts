import { IsString, IsArray, IsNotEmpty, ArrayMinSize } from 'class-validator';

export class CreateOperationalRoleDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsArray()
  @ArrayMinSize(1)
  permissionCodes: string[];
}
