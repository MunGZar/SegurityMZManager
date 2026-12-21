import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/infrastructure/guards/jwt-auth.guard';
import { GenerateQuoteDraftDto } from '../../application/dtos/generate-quote-draft.dto';
import { AiQuotationAgentService } from '../../application/services/ai-quotation-agent.service';

@ApiTags('Agente IA')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('ai-agent')
export class AiAgentController {
  constructor(private readonly agentService: AiQuotationAgentService) {}

  @Post('quote-draft')
  @ApiOperation({
    summary:
      'Generar borrador de cotización CCTV con equipos y accesorios reales de la base de datos',
  })
  generateQuoteDraft(@Body() dto: GenerateQuoteDraftDto) {
    return this.agentService.generateQuoteDraft(dto.prompt, dto.preferredBrand);
  }
}
