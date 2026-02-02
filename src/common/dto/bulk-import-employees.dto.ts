import { Type } from 'class-transformer';
import {
  IsArray,
  ValidateNested,
  ArrayMinSize,
  ArrayMaxSize,
} from 'class-validator';
import { CreateEmployeeDto } from './create-employee.dto';

export class BulkImportEmployeesDto {
  @IsArray()
  @ValidateNested({ each: true })
  @ArrayMinSize(1)
  @ArrayMaxSize(500)
  @Type(() => CreateEmployeeDto)
  employees: CreateEmployeeDto[];
}
