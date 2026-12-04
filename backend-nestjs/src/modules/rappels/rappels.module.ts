import { Module } from '@nestjs/common';
import { RappelsController } from './rappels.controller';
import { RappelsService } from './rappels.service';

@Module({
  controllers: [RappelsController],
  providers: [RappelsService],
  exports: [RappelsService],
})
export class RappelsModule {}
