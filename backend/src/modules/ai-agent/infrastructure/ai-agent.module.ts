import { Module } from '@nestjs/common';
import { PrismaModule } from '../../../prisma/prisma.module';
import { AiQuotationAgentService } from '../application/services/ai-quotation-agent.service';
import { AiAgentController } from './controllers/ai-agent.controller';

@Module({
  imports: [PrismaModule],
  controllers: [AiAgentController],
  providers: [AiQuotationAgentService],
})
export class AiAgentModule {}
