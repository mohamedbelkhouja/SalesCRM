import {
  Controller,
  Get,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import { ActivityLogService } from './activity-logs.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@Controller('activity-logs')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
export class ActivityLogsController {
  constructor(private readonly activityLogsService: ActivityLogService) {}

  @Get()
  async index(@Query('page') page?: string, @Req() req?: Request) {
    const pageNum = page ? parseInt(page, 10) : 1;
    const protocol = req?.protocol || 'http';
    const host = req?.get('host') || '127.0.0.1:8000';
    const baseUrl = `${protocol}://${host}/api/activity-logs`;

    return this.activityLogsService.findAllPaginated(pageNum, 50, baseUrl);
  }
}
