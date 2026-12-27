import { Module } from '@nestjs/common';
import { PrismaModule } from '../../../prisma/prisma.module';
import { AiQuotationAgentService } from '../application/services/ai-quotation-agent.service';
import { CatalogSelectorService } from '../application/services/catalog-selector.service';
import { CctvSolutionDesignerService } from '../application/services/cctv-solution-designer.service';
import { QuoteValidatorService } from '../application/services/quote-validator.service';
import { RequirementParserService } from '../application/services/requirement-parser.service';
import { AiAgentController } from './controllers/ai-agent.controller';

@Module({
  imports: [PrismaModule],
  controllers: [AiAgentController],
  providers: [
    RequirementParserService,
    CctvSolutionDesignerService,
    CatalogSelectorService,
    QuoteValidatorService,
    AiQuotationAgentService,
  ],
})
export class AiAgentModule {}
