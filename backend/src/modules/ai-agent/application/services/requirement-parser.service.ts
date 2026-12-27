import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  CabinetType,
  CctvTechnology,
  EnvironmentType,
  InstallationScenario,
  ParsedRequirements,
  QualityTier,
  RecordingMode,
} from '../../domain/cctv-agent.types';

const STANDARD_CHANNELS = [4, 8, 16, 32] as const;

interface GeminiParsedShape {
  cameraCount?: number;
  channels?: number;
  resolution?: string | null;
  technology?: CctvTechnology;
  brand?: string | null;
  cabinetType?: CabinetType | null;
  environment?: EnvironmentType | null;
  indoorCount?: number;
  outdoorCount?: number;
  storageDays?: number;
  storageTb?: number;
  recordingMode?: RecordingMode;
  includeAccessories?: boolean;
  includeInstallation?: boolean;
  onlyEquipment?: boolean;
  remoteViewing?: boolean;
  scenario?: InstallationScenario | null;
  qualityTier?: QualityTier;
  requestedTiers?: QualityTier[];
  budgetMax?: number | null;
}

@Injectable()
export class RequirementParserService {
  private readonly logger = new Logger(RequirementParserService.name);

  constructor(private readonly configService: ConfigService) {}

  normalizeChannels(count: number): number {
    for (const ch of STANDARD_CHANNELS) {
      if (count <= ch) return ch;
    }
    return 32;
  }

  async parse(
    prompt: string,
    preferredBrand?: string,
  ): Promise<{
    requirements: ParsedRequirements;
    engine: 'gemini' | 'local-cctv-engine';
  }> {
    const fallback = this.parseDeterministic(prompt, preferredBrand);
    const apiKey = this.configService.get<string>('GEMINI_API_KEY')?.trim();
    if (!apiKey) {
      return { requirements: fallback, engine: 'local-cctv-engine' };
    }

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `Extrae requerimientos técnicos de CCTV en JSON estricto con llaves: cameraCount (number), channels (4|8|16|32), resolution ("2MP"|"4MP"|"5MP"|"8MP"|null), technology ("ANALOG"|"IP"|"WIFI"), brand (string|null), cabinetType ("DOMO"|"BALA"|"PTZ"|null), environment ("INDOOR"|"OUTDOOR"|"MIXED"|null), indoorCount (number), outdoorCount (number), storageDays (number), recordingMode ("CONTINUOUS"|"MOTION"), includeAccessories (boolean), includeInstallation (boolean), onlyEquipment (boolean), remoteViewing (boolean), scenario ("HOME"|"COMMERCIAL"|"INDUSTRIAL"|null), qualityTier ("ECONOMICA"|"RECOMENDADA"|"PREMIUM"), requestedTiers (array de "ECONOMICA"|"RECOMENDADA"|"PREMIUM"), budgetMax (number|null). Solicitud: "${prompt}"${preferredBrand ? ` Marca preferida: ${preferredBrand}` : ''}`,
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.1,
          },
        }),
      });

      if (!res.ok) {
        return { requirements: fallback, engine: 'local-cctv-engine' };
      }

      const data = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        return { requirements: fallback, engine: 'local-cctv-engine' };
      }

      const parsed = JSON.parse(rawText) as GeminiParsedShape;
      const cameraCount =
        parsed.cameraCount && Number(parsed.cameraCount) > 0
          ? Math.round(Number(parsed.cameraCount))
          : fallback.cameraCount;
      const rawChannels = STANDARD_CHANNELS.includes(
        Number(parsed.channels) as (typeof STANDARD_CHANNELS)[number],
      )
        ? Number(parsed.channels)
        : fallback.channels;
      const channels = Math.max(
        rawChannels,
        this.normalizeChannels(cameraCount),
      );
      const onlyEquipment = parsed.onlyEquipment ?? fallback.onlyEquipment;
      const includeInstallation = onlyEquipment
        ? false
        : (parsed.includeInstallation ?? fallback.includeInstallation);
      const includeAccessories = onlyEquipment
        ? false
        : (parsed.includeAccessories ?? fallback.includeAccessories);

      const requestedTiers =
        Array.isArray(parsed.requestedTiers) && parsed.requestedTiers.length > 0
          ? parsed.requestedTiers
          : fallback.requestedTiers;

      return {
        engine: 'gemini',
        requirements: {
          ...fallback,
          cameraCount,
          channels,
          resolution: parsed.resolution ?? fallback.resolution,
          technology: parsed.technology ?? fallback.technology,
          brand: preferredBrand?.trim() || parsed.brand || fallback.brand,
          cabinetType: parsed.cabinetType ?? fallback.cabinetType,
          environment: parsed.environment ?? fallback.environment,
          indoorCount:
            typeof parsed.indoorCount === 'number' && parsed.indoorCount >= 0
              ? parsed.indoorCount
              : fallback.indoorCount,
          outdoorCount:
            typeof parsed.outdoorCount === 'number' && parsed.outdoorCount >= 0
              ? parsed.outdoorCount
              : fallback.outdoorCount,
          storageDays:
            parsed.storageDays && parsed.storageDays > 0
              ? Math.round(parsed.storageDays)
              : fallback.storageDays,
          recordingMode: parsed.recordingMode ?? fallback.recordingMode,
          includeAccessories,
          includeInstallation,
          onlyEquipment,
          remoteViewing: parsed.remoteViewing ?? fallback.remoteViewing,
          scenario: parsed.scenario ?? fallback.scenario,
          qualityTier: parsed.qualityTier ?? fallback.qualityTier,
          requestedTiers,
          budgetMax:
            parsed.budgetMax && parsed.budgetMax > 0
              ? Number(parsed.budgetMax)
              : fallback.budgetMax,
        },
      };
    } catch (err) {
      this.logger.warn(`Gemini fallback triggered: ${(err as Error).message}`);
      return { requirements: fallback, engine: 'local-cctv-engine' };
    }
  }

  parseDeterministic(
    prompt: string,
    preferredBrand?: string,
  ): ParsedRequirements {
    const text = prompt.toLowerCase();
    const assumptions: string[] = [];
    const clarifications: string[] = [];

    // 1. Cámaras interiores / exteriores explícitas
    const indoorMatch = text.match(
      /(\d+)\s*(?:c[aá]maras?\s*)?(?:de\s*)?(?:interior(?:es)?|domo(?:s)?|adentro)/,
    );
    const outdoorMatch = text.match(
      /(\d+)\s*(?:c[aá]maras?\s*)?(?:de\s*)?(?:exterior(?:es)?|bala(?:s)?|afuera|intemperie)/,
    );
    const splitIndoor = indoorMatch ? Number(indoorMatch[1]) : 0;
    const splitOutdoor = outdoorMatch ? Number(outdoorMatch[1]) : 0;

    const chMatch =
      text.match(/(?:dvr|nvr|xvr|canales|ch)\s*(?:de\s*)?(\d+)/) ||
      text.match(/(\d+)\s*(?:canales|ch)/);
    let channels = chMatch ? this.normalizeChannels(Number(chMatch[1])) : 0;

    const camMatch = text.match(
      /(\d+)\s*(?:c[aá]maras?|cam|domos?|balas?|equipos)/,
    );
    let cameraCount = 0;
    if (splitIndoor + splitOutdoor > 0) {
      cameraCount = Math.max(
        splitIndoor + splitOutdoor,
        camMatch ? Number(camMatch[1]) : 0,
      );
    } else if (camMatch) {
      cameraCount = Math.max(1, Number(camMatch[1]));
    } else if (channels > 0) {
      cameraCount = channels;
      assumptions.push(
        `Cantidad de cámaras asumida según grabador de ${channels} canales.`,
      );
    } else {
      cameraCount = 4;
      assumptions.push(
        'No se indicó cantidad exacta de cámaras; se diseñó una solución base de 4 cámaras.',
      );
      clarifications.push(
        '¿Cuántas cámaras necesitas exactamente y cuántas irán en interior vs exterior?',
      );
    }

    if (channels === 0 || cameraCount > channels) {
      channels = this.normalizeChannels(cameraCount);
    }

    // 2. Ambiente (interior / exterior / mixto)
    const mentionsIndoor = /\b(?:interior(?:es)?|adentro|oficina|local)\b/.test(
      text,
    );
    const mentionsOutdoor =
      /\b(?:exterior(?:es)?|afuera|intemperie|calle|fachada|parqueadero)\b/.test(
        text,
      );

    let environment: EnvironmentType | null = null;
    let indoorCount = 0;
    let outdoorCount = 0;

    if (splitIndoor > 0 && splitOutdoor > 0) {
      environment = 'MIXED';
      indoorCount = splitIndoor;
      outdoorCount = splitOutdoor;
    } else if (mentionsIndoor && mentionsOutdoor) {
      environment = 'MIXED';
      indoorCount = Math.ceil(cameraCount / 2);
      outdoorCount = cameraCount - indoorCount;
      assumptions.push(
        `Instalación mixta asumida: ${indoorCount} cámaras interiores (domo) y ${outdoorCount} exteriores (bala).`,
      );
    } else if (mentionsOutdoor || splitOutdoor > 0) {
      environment = 'OUTDOOR';
      outdoorCount = cameraCount;
    } else if (mentionsIndoor || splitIndoor > 0) {
      environment = 'INDOOR';
      indoorCount = cameraCount;
    }

    // 3. Tecnología (WIFI vs IP vs ANALOG)
    let technology: CctvTechnology = 'ANALOG';
    if (
      /\b(?:wi-?fi|inal[aá]mbric[ao]s?|sin\s+cable)\b/.test(text) &&
      !/\b(?:dvr|xvr|nvr)\b/.test(text)
    ) {
      technology = 'WIFI';
    } else if (
      /\b(?:nvr|ip|poe)\b/.test(text) &&
      !/\b(?:dvr|xvr|turbo|hd-?tvi|hdcvi|anal[oó]g)/i.test(text)
    ) {
      technology = 'IP';
    } else if (
      !/\b(?:dvr|xvr|nvr|ip|poe|wi-?fi|anal[oó]g)/i.test(text)
    ) {
      assumptions.push(
        'Tecnología analógica HD (DVR/XVR) seleccionada por mejor relación costo-beneficio al no especificarse IP/Wi-Fi.',
      );
    }

    // 4. Calidad / Alternativas solicitadas
    const wantsEconomic =
      /\b(?:econ[oó]mic[ao]|barat[ao]|b[aá]sic[ao]|menor\s+costo|presupuesto\s+bajo)\b/.test(
        text,
      );
    const wantsPremium =
      /\b(?:mejor\s+calidad|premium|alta\s+gama|profesional|colorvu|full\s+color|4k|8\s*mp)\b/.test(
        text,
      );
    const wantsMultipleOptions =
      /\b(?:opciones|alternativas|cotizaciones|comparar)\b/.test(text) ||
      (wantsEconomic && wantsPremium);

    let qualityTier: QualityTier = 'RECOMENDADA';
    if (wantsEconomic && !wantsPremium) qualityTier = 'ECONOMICA';
    else if (wantsPremium && !wantsEconomic) qualityTier = 'PREMIUM';

    const requestedTiers: QualityTier[] = wantsMultipleOptions
      ? wantsEconomic && wantsPremium
        ? ['ECONOMICA', 'PREMIUM']
        : ['ECONOMICA', 'RECOMENDADA', 'PREMIUM']
      : [qualityTier];

    // 5. Resolución
    let resolution: string | null = null;
    if (/\b(?:8\s*mp|8\s*mpx|4k)\b/.test(text)) resolution = '8MP';
    else if (/\b(?:5\s*mp|5\s*mpx|3k)\b/.test(text)) resolution = '5MP';
    else if (/\b(?:4\s*mp|4\s*mpx|2k)\b/.test(text)) resolution = '4MP';
    else if (/\b(?:2\s*mp|2\s*mpx|1080p?|full\s*hd|fhd)\b/.test(text))
      resolution = '2MP';
    else if (
      /\b(?:buena\s+calidad|alta\s+calidad|nitid[ao]|clara)\b/.test(text)
    ) {
      resolution = technology === 'IP' ? '4MP' : '5MP';
      assumptions.push(
        `Resolución ${resolution} seleccionada para cumplir con "buena calidad de imagen".`,
      );
    }

    // 6. Marca
    let brand: string | null = preferredBrand?.trim() || null;
    if (!brand) {
      if (text.includes('hikvision')) brand = 'Hikvision';
      else if (text.includes('dahua')) brand = 'Dahua';
      else if (text.includes('hilook')) brand = 'HiLook';
      else if (text.includes('imou')) brand = 'IMOU';
      else if (text.includes('ezviz')) brand = 'EZVIZ';
    }

    // 7. Tipo de gabinete
    let cabinetType: CabinetType | null = null;
    if (/\bptz\b/.test(text)) cabinetType = 'PTZ';
    else if (environment === 'INDOOR' || /\bdomo\b/.test(text))
      cabinetType = 'DOMO';
    else if (
      environment === 'OUTDOOR' ||
      /\b(?:bala|bullet)\b/.test(text)
    )
      cabinetType = 'BALA';

    // 8. Días de almacenamiento y TB explícitos
    const daysMatch = text.match(/(\d+)\s*d[ií]as/);
    const storageDays = daysMatch ? Math.max(1, Number(daysMatch[1])) : 15;
    if (!daysMatch) {
      assumptions.push('Retención base asumida de 15 días de grabación.');
    }

    const tbMatch = text.match(/(\d+)\s*tb/);
    const storageTb = tbMatch ? Math.max(1, Number(tbMatch[1])) : 0;

    const recordingMode: RecordingMode =
      /\b(?:por\s+movimiento|detecci[oó]n\s+de\s+movimiento|motion)\b/.test(
        text,
      )
        ? 'MOTION'
        : 'CONTINUOUS';

    // 9. Alcance comercial: solo equipos / sin accesorios / instalación
    const onlyEquipment = /\bsolo\s+(?:los\s+)?equipos\b/.test(text);
    const noInstall =
      onlyEquipment || /\bsin\s+instalaci[oó]n\b/.test(text);
    const noAccessories =
      onlyEquipment || /\bsin\s+accesorios\b/.test(text);

    // 10. Escenario y visualización móvil
    let scenario: InstallationScenario | null = null;
    if (
      /\b(?:negocio|comercial|local|tienda|empresa|oficina|bodega|restaurante)\b/.test(
        text,
      )
    ) {
      scenario = 'COMMERCIAL';
    } else if (
      /\b(?:vivienda|casa|hogar|apartamento|finca|residencial)\b/.test(text)
    ) {
      scenario = 'HOME';
    } else if (/\b(?:planta|f[aá]brica|industrial)\b/.test(text)) {
      scenario = 'INDUSTRIAL';
    }

    const remoteViewing =
      /\b(?:celular|m[oó]vil|app|tel[eé]fono|remoto|internet|nube)\b/.test(
        text,
      );

    // 11. Presupuesto máximo opcional
    const budgetMatch = text.match(
      /presupuesto\s*(?:de|m[aá]ximo)?\s*\$?\s*([\d.,]+)\s*(m|millones|k)?/i,
    );
    let budgetMax: number | null = null;
    if (budgetMatch) {
      const numeric = Number(budgetMatch[1].replace(/[.,]/g, ''));
      if (!isNaN(numeric) && numeric > 0) {
        const unit = (budgetMatch[2] || '').toLowerCase();
        if (unit.startsWith('m')) budgetMax = numeric * 1_000_000;
        else if (unit === 'k') budgetMax = numeric * 1_000;
        else budgetMax = numeric;
      }
    }

    return {
      cameraCount,
      channels,
      resolution,
      technology,
      brand,
      cabinetType,
      environment,
      indoorCount,
      outdoorCount,
      storageDays,
      storageTb,
      recordingMode,
      includeAccessories: !noAccessories,
      includeInstallation: !noInstall,
      onlyEquipment,
      remoteViewing,
      scenario,
      qualityTier,
      requestedTiers,
      budgetMax,
      assumptions,
      clarifications,
    };
  }
}
