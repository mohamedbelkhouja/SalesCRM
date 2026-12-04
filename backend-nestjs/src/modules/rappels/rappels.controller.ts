import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { RappelsService } from './rappels.service';
import { CreateRappelDto } from './dto/create-rappel.dto';
import { UpdateRappelStatusDto } from './dto/update-rappel-status.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('rappels')
@UseGuards(JwtAuthGuard)
export class RappelsController {
  constructor(private readonly rappelsService: RappelsService) {}

  @Get()
  async index(@CurrentUser() user: any) {
    return this.rappelsService.findAll(user);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async store(@Body() dto: CreateRappelDto, @CurrentUser() user: any) {
    return this.rappelsService.create(dto, user);
  }

  @Patch(':id/status')
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateRappelStatusDto,
    @CurrentUser() user: any,
  ) {
    return this.rappelsService.updateStatus(id, dto, user);
  }
}
