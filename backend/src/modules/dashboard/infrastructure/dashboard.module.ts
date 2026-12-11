import { Module } from '@nestjs/common';
import { PrismaModule } from '../../../prisma/prisma.module';
import { DashboardController } from './controllers/dashboard.controller';
import { GetDashboardSummaryUseCase } from '../application/use-cases/get-dashboard-summary.use-case';

@Module({
  imports: [PrismaModule],
  controllers: [DashboardController],
  providers: [GetDashboardSummaryUseCase],
})
export class DashboardModule {}
