import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { costCentre } from '../../common/entities/costCentre.entity';
import { CreateCostCentreDto } from '../../common/dto/create-cost-centre.dto';

@Injectable()
export class CostCentresService {
  constructor(
    @InjectRepository(costCentre)
    private readonly costCentreRepo: Repository<costCentre>,
  ) {}

    async create(dto: CreateCostCentreDto) {


  try {
    //  THIS IS THE KEY LINE
    const entity = this.costCentreRepo.create(dto);

  

    const saved = await this.costCentreRepo.save(entity);

   
    return saved;
  } catch (error) {
   
    throw error;
  }
    }



  async findAll() {
  return this.costCentreRepo.find({
    order: { displayOrder: 'ASC' },
  });
}

async findOne(id: string) {
  return this.costCentreRepo.findOne({
    where: { id },
  });
}

async update(id: string, dto: CreateCostCentreDto) {
  await this.costCentreRepo.update(id, dto);
  return this.findOne(id);

}

async delete(id: string) {
  await this.costCentreRepo.delete(id);
  return { message: `Cost centre with id ${id} deleted successfully` }; 

}}
