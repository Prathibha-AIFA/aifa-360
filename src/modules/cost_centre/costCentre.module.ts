import { Module } from '@nestjs/common';
import { costCentreController } from './costCentre.controller';
import { costCentre } from '../../common/entities/costCentre.entity';
import { TypeOrmModule } from '@nestjs/typeorm/dist/typeorm.module';
import { CostCentresService } from './cost-centres.service';

@Module({
  imports: [TypeOrmModule.forFeature([costCentre])],
  controllers: [costCentreController],
  providers: [CostCentresService],
  exports: [CostCentresService],
})
export class CostCentreModule {}
