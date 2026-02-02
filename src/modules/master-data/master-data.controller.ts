import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseInterceptors,
} from '@nestjs/common';
import { MasterDataService } from './master-data.service';
import { EnhancedAuditInterceptor } from '../audit/enhanced-audit.interceptor';

@Controller('api/master-data')
@UseInterceptors(EnhancedAuditInterceptor)
export class MasterDataController {
  constructor(private readonly masterDataService: MasterDataService) {}

  // ─── Categories ───

  @Get('categories')
  findAllCategories() {
    return this.masterDataService.findAllCategories();
  }

  @Get('categories/:code')
  findCategoryByCode(@Param('code') code: string) {
    return this.masterDataService.findCategoryByCode(code);
  }

  @Post('categories')
  createCategory(@Body() body: { code: string; name: string; description?: string }) {
    return this.masterDataService.createCategory(body);
  }

  @Put('categories/:code')
  updateCategory(
    @Param('code') code: string,
    @Body() body: { name?: string; description?: string; isActive?: boolean },
  ) {
    return this.masterDataService.updateCategory(code, body);
  }

  @Delete('categories/:code')
  deleteCategory(@Param('code') code: string) {
    return this.masterDataService.deleteCategory(code);
  }

  // ─── Values ───

  @Get(':categoryCode')
  findValuesByCategory(
    @Param('categoryCode') categoryCode: string,
    @Query('includeInactive') includeInactive?: string,
  ) {
    return this.masterDataService.findValuesByCategory(
      categoryCode,
      includeInactive === 'true',
    );
  }

  @Get(':categoryCode/:valueCode')
  findValueByCode(
    @Param('categoryCode') categoryCode: string,
    @Param('valueCode') valueCode: string,
  ) {
    return this.masterDataService.findValueByCode(categoryCode, valueCode);
  }

  @Post(':categoryCode')
  createValue(
    @Param('categoryCode') categoryCode: string,
    @Body() body: { code: string; value: string; displayOrder?: number; metadata?: string },
  ) {
    return this.masterDataService.createValue({ ...body, categoryCode });
  }

  @Post(':categoryCode/bulk')
  createManyValues(
    @Param('categoryCode') categoryCode: string,
    @Body() body: { values: Array<{ code: string; value: string; displayOrder?: number; metadata?: string }> },
  ) {
    return this.masterDataService.createManyValues(categoryCode, body.values);
  }

  @Put(':categoryCode/:valueCode')
  updateValue(
    @Param('categoryCode') categoryCode: string,
    @Param('valueCode') valueCode: string,
    @Body() body: { value?: string; displayOrder?: number; metadata?: string; isActive?: boolean },
  ) {
    return this.masterDataService.updateValue(categoryCode, valueCode, body);
  }

  @Delete(':categoryCode/:valueCode')
  deleteValue(
    @Param('categoryCode') categoryCode: string,
    @Param('valueCode') valueCode: string,
  ) {
    return this.masterDataService.deleteValue(categoryCode, valueCode);
  }
}
