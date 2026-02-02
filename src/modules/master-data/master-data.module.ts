import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MasterDataCategory, MasterDataValue } from '../../common/entities/master-data.entity';
import { MasterDataService } from './master-data.service';
import { MasterDataController } from './master-data.controller';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([MasterDataCategory, MasterDataValue]),
    AuditModule,
  ],
  controllers: [MasterDataController],
  providers: [MasterDataService],
  exports: [MasterDataService],
})
export class MasterDataModule {}
