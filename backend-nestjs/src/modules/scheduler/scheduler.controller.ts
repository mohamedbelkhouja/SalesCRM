import { Controller, Post, UseGuards } from '@nestjs/common';
import { SchedulerService } from './scheduler.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@Controller('check-schedules')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
export class SchedulerController {
  constructor(private readonly schedulerService: SchedulerService) {}

  @Post()
  async triggerManualCheck() {
    const results = await this.schedulerService.checkSchedules();
    return {
      message: 'Vérification des rendez-vous et des rappels terminée.',
      results,
    };
  }
}
