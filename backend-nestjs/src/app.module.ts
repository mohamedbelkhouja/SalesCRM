import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller';
import { DatabaseModule } from './database/database.module';
import { MailModule } from './modules/mail/mail.module';
import { ActivityLogsModule } from './modules/activity-logs/activity-logs.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { ServicesModule } from './modules/services/services.module';
import { ClientsModule } from './modules/clients/clients.module';
import { ContactsModule } from './modules/contacts/contacts.module';
import { RappelsModule } from './modules/rappels/rappels.module';
import { RendezVousModule } from './modules/rendez-vous/rendez-vous.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { StatisticsModule } from './modules/statistics/statistics.module';
import { SchedulerModule } from './modules/scheduler/scheduler.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    ScheduleModule.forRoot(),
    DatabaseModule,
    MailModule,
    ActivityLogsModule,
    AuthModule,
    UsersModule,
    ServicesModule,
    ClientsModule,
    ContactsModule,
    RappelsModule,
    RendezVousModule,
    NotificationsModule,
    StatisticsModule,
    SchedulerModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
