import { IsOptional, IsString, IsArray, IsInt, Min, Max } from 'class-validator';
import { Type, Transform } from 'class-transformer';

// Ensure query string values are always arrays (handles both ?key=val and ?key[]=val)
const ToArray = () =>
  Transform(({ value }) => {
    if (value === undefined || value === null) return undefined;
    return Array.isArray(value) ? value : [value];
  });

export class AuditLogFilterDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  startDate?: string;

  @IsOptional()
  @IsString()
  endDate?: string;

  @IsOptional()
  @ToArray()
  @IsArray()
  actions?: string[]; // ['CREATE', 'UPDATE', 'DELETE']

  @IsOptional()
  @ToArray()
  @IsArray()
  entityTypes?: string[]; // ['Employee', 'Project']

  @IsOptional()
  @ToArray()
  @IsArray()
  userNames?: string[];

  @IsOptional()
  @IsString()
  ipAddress?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  limit?: number;
}
