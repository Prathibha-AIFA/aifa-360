import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MasterDataCategory, MasterDataValue } from '../../common/entities/master-data.entity';

@Injectable()
export class MasterDataService {
  constructor(
    @InjectRepository(MasterDataCategory)
    private categoryRepo: Repository<MasterDataCategory>,
    @InjectRepository(MasterDataValue)
    private valueRepo: Repository<MasterDataValue>,
  ) {}

  // ─── Categories ───

  async findAllCategories() {
    return this.categoryRepo.find({
      where: { isActive: true },
      order: { name: 'ASC' },
    });
  }

  async findCategoryByCode(code: string) {
    const category = await this.categoryRepo.findOne({
      where: { code },
      relations: ['values'],
    });
    if (!category) {
      throw new NotFoundException(`Category with code '${code}' not found`);
    }
    return category;
  }

  async createCategory(data: { code: string; name: string; description?: string }) {
    const existing = await this.categoryRepo.findOne({ where: { code: data.code } });
    if (existing) {
      throw new BadRequestException(`Category with code '${data.code}' already exists`);
    }
    const category = this.categoryRepo.create(data);
    return this.categoryRepo.save(category);
  }

  async updateCategory(code: string, data: { name?: string; description?: string; isActive?: boolean }) {
    const category = await this.findCategoryByCode(code);
    Object.assign(category, data);
    return this.categoryRepo.save(category);
  }

  async deleteCategory(code: string) {
    const category = await this.findCategoryByCode(code);
    // Remove all values in this category first
    await this.valueRepo.delete({ categoryCode: code });
    await this.categoryRepo.remove(category);
    return { message: `Category '${code}' and its values deleted successfully` };
  }

  // ─── Values ───

  async findValuesByCategory(categoryCode: string, includeInactive = false) {
    const where: any = { categoryCode };
    if (!includeInactive) {
      where.isActive = true;
    }
    return this.valueRepo.find({
      where,
      order: { displayOrder: 'ASC', value: 'ASC' },
    });
  }

  async findValueByCode(categoryCode: string, valueCode: string) {
    const value = await this.valueRepo.findOne({
      where: { categoryCode, code: valueCode },
    });
    if (!value) {
      throw new NotFoundException(
        `Value with code '${valueCode}' not found in category '${categoryCode}'`,
      );
    }
    return value;
  }

  async createValue(data: {
    categoryCode: string;
    code: string;
    value: string;
    displayOrder?: number;
    metadata?: string;
  }) {
    // Verify category exists
    const category = await this.categoryRepo.findOne({
      where: { code: data.categoryCode },
    });
    if (!category) {
      throw new BadRequestException(`Category '${data.categoryCode}' does not exist`);
    }

    const existing = await this.valueRepo.findOne({
      where: { categoryCode: data.categoryCode, code: data.code },
    });
    if (existing) {
      throw new BadRequestException(
        `Value with code '${data.code}' already exists in category '${data.categoryCode}'`,
      );
    }

    const value = this.valueRepo.create(data);
    return this.valueRepo.save(value);
  }

  async createManyValues(categoryCode: string, values: Array<{ code: string; value: string; displayOrder?: number; metadata?: string }>) {
    // Verify category exists
    const category = await this.categoryRepo.findOne({
      where: { code: categoryCode },
    });
    if (!category) {
      throw new BadRequestException(`Category '${categoryCode}' does not exist`);
    }

    const results = [];
    for (const val of values) {
      const existing = await this.valueRepo.findOne({
        where: { categoryCode, code: val.code },
      });
      if (!existing) {
        const entity = this.valueRepo.create({ ...val, categoryCode });
        results.push(await this.valueRepo.save(entity));
      }
    }
    return results;
  }

  async updateValue(
    categoryCode: string,
    valueCode: string,
    data: { value?: string; displayOrder?: number; metadata?: string; isActive?: boolean },
  ) {
    const value = await this.findValueByCode(categoryCode, valueCode);
    Object.assign(value, data);
    return this.valueRepo.save(value);
  }

  async deleteValue(categoryCode: string, valueCode: string) {
    const value = await this.findValueByCode(categoryCode, valueCode);
    await this.valueRepo.remove(value);
    return { message: `Value '${valueCode}' deleted from category '${categoryCode}'` };
  }

  // ─── Bulk Operations ───

  async seedCategoryWithValues(
    categoryData: { code: string; name: string; description?: string },
    values: Array<{ code: string; value: string; displayOrder?: number; metadata?: string }>,
  ) {
    // Create category if not exists
    let category = await this.categoryRepo.findOne({ where: { code: categoryData.code } });
    if (!category) {
      category = this.categoryRepo.create(categoryData);
      await this.categoryRepo.save(category);
    }

    // Create values that don't exist
    for (const val of values) {
      const existing = await this.valueRepo.findOne({
        where: { categoryCode: categoryData.code, code: val.code },
      });
      if (!existing) {
        const entity = this.valueRepo.create({ ...val, categoryCode: categoryData.code });
        await this.valueRepo.save(entity);
      }
    }

    return this.findCategoryByCode(categoryData.code);
  }
}
