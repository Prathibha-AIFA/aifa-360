import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { CreateCostCentreDto } from '../../common/dto/create-cost-centre.dto';
import { CostCentresService } from './cost-centres.service';

@Controller('cost-centres')
export class costCentreController {
     constructor(private readonly service: CostCentresService) {}

    @Get()
    getCostCentres(){
        return this.service.findAll();
    }

    @Get(':id')
    getCostCentre(@Param('id') id: string) {
        return this.service.findOne(id);
    }

    @Post()
    async postCostCentres(@Body() body: any) {
    
    return this.service.create(body);
    }


    @Put(':id')
    async putCostCentres(@Body() body: CreateCostCentreDto, @Param('id') id: string) {
        return this.service.update(id, body);
    }

    @Delete(':id')
    async deleteCostCentre(@Param('id') id: string) {
        return this.service.delete(id);
    }
}
