import { PipeTransform, Injectable, BadRequestException } from '@nestjs/common';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { CreateEmployeeDto } from '../../common/dto/create-employee.dto';

@Injectable()
export class BulkValidationPipe implements PipeTransform {
  async transform(value: any) {
    if (!value?.employees || !Array.isArray(value.employees)) {
      throw new BadRequestException(
        'Request body must contain an "employees" array',
      );
    }

    if (value.employees.length === 0) {
      throw new BadRequestException('Employees array cannot be empty');
    }

    if (value.employees.length > 500) {
      throw new BadRequestException(
        'Cannot import more than 500 employees at once',
      );
    }

    const dtoErrors: Array<{ row: number; field: string; message: string }> =
      [];
    const validDtos: CreateEmployeeDto[] = [];

    for (let i = 0; i < value.employees.length; i++) {
      const instance = plainToInstance(CreateEmployeeDto, value.employees[i]);
      const errors = await validate(instance, { whitelist: true });

      if (errors.length > 0) {
        for (const err of errors) {
          const messages = Object.values(err.constraints || {});
          for (const msg of messages) {
            dtoErrors.push({
              row: i + 2, // Excel row number (header is row 1)
              field: err.property,
              message: msg,
            });
          }
        }
      }
      validDtos.push(instance);
    }

    return { employees: validDtos, dtoErrors };
  }
}
