import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ServicesService } from './services.service';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('services')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) {}

  @Get()
  async index(@Query('only_active') onlyActive?: string) {
    const isOnlyActive =
      onlyActive === 'true' || onlyActive === '1' || onlyActive === 'yes';
    return this.servicesService.findAll(isOnlyActive);
  }

  @Post()
  @Roles('admin')
  @HttpCode(HttpStatus.CREATED)
  async store(@Body() dto: CreateServiceDto, @CurrentUser() user: any) {
    return this.servicesService.create(dto, user);
  }

  @Put(':id')
  @Roles('admin')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateServiceDto,
    @CurrentUser() user: any,
  ) {
    return this.servicesService.update(id, dto, user);
  }

  @Patch(':id/toggle-active')
  @Roles('admin')
  async toggleActive(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: any,
  ) {
    return this.servicesService.toggleActive(id, user);
  }
}
