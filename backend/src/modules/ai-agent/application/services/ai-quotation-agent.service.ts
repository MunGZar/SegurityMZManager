import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../../prisma/prisma.service';

export interface ParsedRequirements {
  cameraCount: number;
  channels: number;
  resolution: string | null; // e.g. '5MP', '4MP', '2MP', '8MP'
  technology: 'IP' | 'ANALOG';
  brand: string | null;
  cabinetType: 'DOMO' | 'BALA' | 'PTZ' | null;
  storageTb: number;
  includeAccessories: boolean;
  includeInstallation: boolean;
}

export interface DraftQuoteItem {
  productoId?: string;
  tipo: 'PRODUCTO' | 'SERVICIO';
  nombre: string;
  descripcion?: string;
  cantidad: number;
  precioUnit: number;
  role: string;
}

@Injectable()
export class AiQuotationAgentService {
  private readonly logger = new Logger(AiQuotationAgentService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async generateQuoteDraft(prompt: string, preferredBrand?: string) {
    const { requirements, engine } = await this.skillParseRequirements(
      prompt,
      preferredBrand,
    );

    const catalog = await this.prisma.producto.findMany({
      where: { activo: true, deletedAt: null },
      include: { marca: true, categoria: true },
    });

    const items: DraftQuoteItem[] = [];
    const warnings: string[] = [];

    // Skill 2A: Grabador (DVR / XVR o NVR)
    const recorder = this.skillFindRecorder(catalog, requirements);
    if (recorder) {
      items.push({
        productoId: recorder.id,
        tipo: 'PRODUCTO',
        nombre: recorder.nombre,
        descripcion:
          recorder.descripcion ||
          `${recorder.marca?.nombre || ''} ${recorder.codigoInterno}`.trim(),
        cantidad: 1,
        precioUnit: Number(recorder.precioVenta),
        role: 'Grabador',
      });
    } else {
      warnings.push(
        `No se encontró un ${requirements.technology === 'IP' ? 'NVR' : 'DVR/XVR'} activo de ${requirements.channels} canales exacto.`,
      );
    }

    // Skill 2B: Cámaras
    const camera = this.skillFindCamera(catalog, requirements);
    if (camera) {
      items.push({
        productoId: camera.id,
        tipo: 'PRODUCTO',
        nombre: camera.nombre,
        descripcion:
          camera.descripcion ||
          `${camera.marca?.nombre || ''} ${camera.codigoInterno}`.trim(),
        cantidad: requirements.cameraCount,
        precioUnit: Number(camera.precioVenta),
        role: 'Cámaras',
      });
    } else {
      warnings.push(
        `No se encontró una cámara activa de ${requirements.resolution || 'la resolución solicitada'}.`,
      );
    }

    // Skill 2C: Disco Duro
    const hdd = this.skillFindStorage(catalog, requirements.storageTb);
    if (hdd) {
      items.push({
        productoId: hdd.id,
        tipo: 'PRODUCTO',
        nombre: hdd.nombre,
        descripcion:
          hdd.descripcion || `Almacenamiento ${requirements.storageTb}TB`,
        cantidad: 1,
        precioUnit: Number(hdd.precioVenta),
        role: 'Almacenamiento',
      });
    } else {
      warnings.push('No se encontró disco duro activo en el catálogo.');
    }

    // Skill 2D: Accesorios de instalación desde la BD
    if (requirements.includeAccessories) {
      const accessories = this.skillFindAccessories(catalog, requirements);
      items.push(...accessories.items);
      warnings.push(...accessories.warnings);
    }

    // Skill 3: Mano de obra / Instalación
    if (requirements.includeInstallation) {
      const cams = requirements.cameraCount;
      items.push({
        tipo: 'SERVICIO',
        nombre: `Instalación y puesta en marcha (${cams} ${cams === 1 ? 'cámara' : 'cámaras'})`,
        descripcion:
          'Montaje físico de cámaras, ponchado/conectores, ajuste de ángulos, configuración de grabador, grabación y acceso remoto en app móvil.',
        cantidad: cams,
        precioUnit: 45000,
        role: 'Servicio de Instalación',
      });
    }

    const estimatedTotal = items.reduce(
      (sum, it) => sum + it.cantidad * it.precioUnit,
      0,
    );

    const summary = this.buildSummary(requirements, items, engine);

    return {
      engine,
      summary,
      requirements,
      items,
      warnings,
      estimatedTotal,
    };
  }

  private async skillParseRequirements(
    prompt: string,
    preferredBrand?: string,
  ): Promise<{
    requirements: ParsedRequirements;
    engine: 'gemini' | 'local-cctv-engine';
  }> {
    const fallback = this.parseRequirementsDeterministic(
      prompt,
      preferredBrand,
    );
    const apiKey = this.configService.get<string>('GEMINI_API_KEY')?.trim();
    if (!apiKey) {
      return { requirements: fallback, engine: 'local-cctv-engine' };
    }

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `Extrae los requerimientos técnicos de CCTV de esta solicitud en JSON estricto con las llaves: cameraCount (number), channels (number: 4, 8, 16 o 32), resolution ("2MP"|"4MP"|"5MP"|"8MP"|null), technology ("IP"|"ANALOG"), brand (string|null), cabinetType ("DOMO"|"BALA"|"PTZ"|null), storageTb (number), includeAccessories (boolean), includeInstallation (boolean). Solicitud: "${prompt}"${preferredBrand ? ` Marca preferida: ${preferredBrand}` : ''}`,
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

      const parsed = JSON.parse(rawText) as Partial<ParsedRequirements>;
      const channels = [4, 8, 16, 32].includes(Number(parsed.channels))
        ? Number(parsed.channels)
        : fallback.channels;
      const cameraCount =
        parsed.cameraCount && Number(parsed.cameraCount) > 0
          ? Number(parsed.cameraCount)
          : channels;

      return {
        engine: 'gemini',
        requirements: {
          cameraCount,
          channels: Math.max(
            channels,
            cameraCount <= 4 ? 4 : cameraCount <= 8 ? 8 : 16,
          ),
          resolution: parsed.resolution ?? fallback.resolution,
          technology: parsed.technology === 'IP' ? 'IP' : fallback.technology,
          brand: preferredBrand || parsed.brand || fallback.brand,
          cabinetType: parsed.cabinetType ?? fallback.cabinetType,
          storageTb:
            parsed.storageTb && Number(parsed.storageTb) > 0
              ? Number(parsed.storageTb)
              : fallback.storageTb,
          includeAccessories: parsed.includeAccessories ?? true,
          includeInstallation: parsed.includeInstallation ?? true,
        },
      };
    } catch (err) {
      this.logger.warn(`Gemini fallback triggered: ${(err as Error).message}`);
      return { requirements: fallback, engine: 'local-cctv-engine' };
    }
  }

  private parseRequirementsDeterministic(
    prompt: string,
    preferredBrand?: string,
  ): ParsedRequirements {
    const text = prompt.toLowerCase();

    const chMatch =
      text.match(/(?:dvr|nvr|xvr|canales|ch)\s*(?:de\s*)?(\d+)/) ||
      text.match(/(\d+)\s*(?:canales|ch)/);
    let channels = chMatch ? Number(chMatch[1]) : 4;
    if (![4, 8, 16, 32].includes(channels)) {
      channels =
        channels <= 4 ? 4 : channels <= 8 ? 8 : channels <= 16 ? 16 : 32;
    }

    const camMatch = text.match(/(\d+)\s*(?:camaras|cámaras|cam|domos|balas)/);
    const cameraCount = camMatch ? Math.max(1, Number(camMatch[1])) : channels;
    if (cameraCount > channels) {
      channels =
        cameraCount <= 4
          ? 4
          : cameraCount <= 8
            ? 8
            : cameraCount <= 16
              ? 16
              : 32;
    }

    let resolution: string | null = null;
    if (/\b(?:8\s*mp|8\s*mpx|4k)\b/.test(text)) resolution = '8MP';
    else if (/\b(?:5\s*mp|5\s*mpx|3k)\b/.test(text)) resolution = '5MP';
    else if (/\b(?:4\s*mp|4\s*mpx|2k)\b/.test(text)) resolution = '4MP';
    else if (/\b(?:2\s*mp|2\s*mpx|1080p?)\b/.test(text)) resolution = '2MP';

    const technology: 'IP' | 'ANALOG' =
      /\b(?:nvr|ip|poe)\b/.test(text) && !/\b(?:dvr|xvr|turbo|hd)\b/.test(text)
        ? 'IP'
        : 'ANALOG';

    let brand: string | null = preferredBrand?.trim() || null;
    if (!brand) {
      if (text.includes('hikvision')) brand = 'Hikvision';
      else if (text.includes('dahua')) brand = 'Dahua';
      else if (text.includes('hilook')) brand = 'HiLook';
      else if (text.includes('imou')) brand = 'IMOU';
      else if (text.includes('ezviz')) brand = 'EZVIZ';
    }

    let cabinetType: 'DOMO' | 'BALA' | 'PTZ' | null = null;
    if (text.includes('domo')) cabinetType = 'DOMO';
    else if (
      text.includes('bala') ||
      text.includes('bullet') ||
      text.includes('exterior')
    )
      cabinetType = 'BALA';
    else if (text.includes('ptz')) cabinetType = 'PTZ';

    const tbMatch = text.match(/(\d+)\s*tb/);
    const storageTb = tbMatch ? Number(tbMatch[1]) : channels >= 16 ? 2 : 1;

    const noInstall = /\bsin\s+instalaci[oó]n\b/.test(text);

    return {
      cameraCount,
      channels,
      resolution,
      technology,
      brand,
      cabinetType,
      storageTb,
      includeAccessories: true,
      includeInstallation: !noInstall,
    };
  }

  private skillFindRecorder<
    T extends {
      id: string;
      codigoInterno: string;
      nombre: string;
      descripcion: string | null;
      precioVenta: unknown;
      marca?: { nombre: string } | null;
      categoria?: { nombre: string } | null;
    },
  >(catalog: T[], req: ParsedRequirements): T | null {
    const isIp = req.technology === 'IP';
    const candidates = catalog.filter((p) => {
      const cat = (p.categoria?.nombre || '').toLowerCase();
      const txt =
        `${p.nombre} ${p.codigoInterno} ${p.descripcion || ''}`.toLowerCase();
      if (isIp) return cat.includes('nvr') || /\bnvr\b/.test(txt);
      return (
        cat.includes('dvr') ||
        cat.includes('xvr') ||
        /\b(?:dvr|xvr|xdvr)\b/.test(txt)
      );
    });

    const scored = candidates
      .map((p) => {
        const txt =
          `${p.nombre} ${p.codigoInterno} ${p.descripcion || ''}`.toLowerCase();
        const brandName = (p.marca?.nombre || '').toLowerCase();
        let score = 0;

        const chPatterns = [
          new RegExp(`\\b${req.channels}\\s*(?:ch|canales)\\b`),
          new RegExp(
            `-(?:7[12]|xvr\\d*)${req.channels < 10 ? '0' : ''}${req.channels}`,
          ),
          new RegExp(`\\b${req.channels}\\b`),
        ];
        if (chPatterns.some((rx) => rx.test(txt))) score += 50;
        if (req.brand && brandName.includes(req.brand.toLowerCase()))
          score += 25;
        if (req.resolution) {
          const mp = req.resolution.replace('MP', '');
          if (new RegExp(`\\b${mp}\\s*mp`).test(txt)) score += 20;
        }
        if (Number(p.precioVenta) > 0) score += 5;

        return { p, score };
      })
      .filter((x) => x.score >= 50)
      .sort(
        (a, b) =>
          b.score - a.score ||
          Number(a.p.precioVenta) - Number(b.p.precioVenta),
      );

    return scored[0]?.p ?? null;
  }

  private skillFindCamera<
    T extends {
      id: string;
      codigoInterno: string;
      nombre: string;
      descripcion: string | null;
      precioVenta: unknown;
      marca?: { nombre: string } | null;
      categoria?: { nombre: string } | null;
    },
  >(catalog: T[], req: ParsedRequirements): T | null {
    const isIp = req.technology === 'IP';
    const candidates = catalog.filter((p) => {
      const cat = (p.categoria?.nombre || '').toLowerCase();
      return cat.includes('cámaras') || cat.includes('camaras');
    });

    const scored = candidates
      .map((p) => {
        const txt =
          `${p.nombre} ${p.codigoInterno} ${p.descripcion || ''}`.toLowerCase();
        const brandName = (p.marca?.nombre || '').toLowerCase();
        let score = 0;

        const looksIp = /\bip\b|ipc-|ds-2cd|poe/.test(txt);
        if (isIp && looksIp) score += 30;
        if (!isIp && !looksIp) score += 30;

        if (req.resolution) {
          const mp = req.resolution.replace('MP', '');
          if (new RegExp(`\\b${mp}\\s*(?:mp|mpx|megapixel)`).test(txt)) {
            score += 45;
          } else if (req.resolution === '5MP' && /\b3k\b/.test(txt)) {
            score += 40;
          } else if (req.resolution === '2MP' && /\b1080p?\b/.test(txt)) {
            score += 40;
          }
        } else {
          score += 10;
        }

        if (req.brand && brandName.includes(req.brand.toLowerCase()))
          score += 20;
        if (req.cabinetType && txt.includes(req.cabinetType.toLowerCase()))
          score += 15;
        if (Number(p.precioVenta) > 0) score += 5;

        return { p, score };
      })
      .sort(
        (a, b) =>
          b.score - a.score ||
          Number(a.p.precioVenta) - Number(b.p.precioVenta),
      );

    return scored[0]?.p ?? null;
  }

  private skillFindStorage<
    T extends {
      id: string;
      codigoInterno: string;
      nombre: string;
      descripcion: string | null;
      precioVenta: unknown;
      categoria?: { nombre: string } | null;
    },
  >(catalog: T[], storageTb: number): T | null {
    const candidates = catalog.filter((p) => {
      const cat = (p.categoria?.nombre || '').toLowerCase();
      const txt = `${p.nombre} ${p.descripcion || ''}`.toLowerCase();
      return (
        (cat.includes('almacenamiento') ||
          /\b(?:disco|hdd|purple|skyhawk)\b/.test(txt)) &&
        !/micro\s*sd|sd\s*card/.test(txt)
      );
    });

    const scored = candidates
      .map((p) => {
        const txt =
          `${p.nombre} ${p.codigoInterno} ${p.descripcion || ''}`.toLowerCase();
        let score = 0;
        if (new RegExp(`\\b${storageTb}\\s*tb\\b`).test(txt)) score += 50;
        if (/purple|skyhawk|vigilancia|surveillance/.test(txt)) score += 20;
        return { p, score };
      })
      .sort(
        (a, b) =>
          b.score - a.score ||
          Number(a.p.precioVenta) - Number(b.p.precioVenta),
      );

    return scored[0]?.p ?? null;
  }

  private skillFindAccessories<
    T extends {
      id: string;
      codigoInterno: string;
      nombre: string;
      descripcion: string | null;
      precioVenta: unknown;
      categoria?: { nombre: string } | null;
    },
  >(catalog: T[], req: ParsedRequirements) {
    const items: DraftQuoteItem[] = [];
    const warnings: string[] = [];
    const cams = req.cameraCount;

    const findBest = (keywords: RegExp, avoid?: RegExp) =>
      catalog
        .filter((p) => {
          const txt =
            `${p.nombre} ${p.codigoInterno} ${p.descripcion || ''}`.toLowerCase();
          return (
            keywords.test(txt) &&
            (!avoid || !avoid.test(txt)) &&
            Number(p.precioVenta) > 0
          );
        })
        .sort((a, b) => Number(a.precioVenta) - Number(b.precioVenta))[0] ??
      null;

    if (req.technology === 'ANALOG') {
      const balun = findBest(/\bbalun\b/, /\bactivo\b/);
      if (balun) {
        items.push({
          productoId: balun.id,
          tipo: 'PRODUCTO',
          nombre: balun.nombre,
          descripcion:
            balun.descripcion || 'Par de video balun para transmisión HD',
          cantidad: cams,
          precioUnit: Number(balun.precioVenta),
          role: 'Video Balun',
        });
      } else {
        warnings.push('No se encontró Video Balun activo en el catálogo.');
      }

      const fuente = findBest(
        /\bfuente\b.*\b12\s*v|\badaptador\b.*\b12\s*v|\b12v\b.*\b(?:1a|2a)\b/,
      );
      if (fuente) {
        items.push({
          productoId: fuente.id,
          tipo: 'PRODUCTO',
          nombre: fuente.nombre,
          descripcion:
            fuente.descripcion || 'Fuente de alimentación 12V por cámara',
          cantidad: cams,
          precioUnit: Number(fuente.precioVenta),
          role: 'Alimentación',
        });
      } else {
        warnings.push('No se encontró fuente 12V en el catálogo.');
      }
    } else {
      const poeSwitch = findBest(/\bswitch\b.*\bpoe\b|\bpoe\b.*\bswitch\b/);
      if (poeSwitch) {
        items.push({
          productoId: poeSwitch.id,
          tipo: 'PRODUCTO',
          nombre: poeSwitch.nombre,
          descripcion: poeSwitch.descripcion || 'Switch PoE para cámaras IP',
          cantidad: 1,
          precioUnit: Number(poeSwitch.precioVenta),
          role: 'Switch PoE',
        });
      }
    }

    const caja = findBest(/\bcaja\s*(?:de\s*)?paso\b|\bcaja\s*estanca\b/);
    if (caja) {
      items.push({
        productoId: caja.id,
        tipo: 'PRODUCTO',
        nombre: caja.nombre,
        descripcion:
          caja.descripcion || 'Protección de conexiones y baluns por cámara',
        cantidad: cams,
        precioUnit: Number(caja.precioVenta),
        role: 'Cajas de Paso',
      });
    }

    const cable = findBest(
      /\bcable\b.*\butp\b|\bbobina\b.*\butp\b|\bcat\s*[56]e?\b/,
      /\bpatch\s*cord\b/,
    );
    if (cable) {
      items.push({
        productoId: cable.id,
        tipo: 'PRODUCTO',
        nombre: cable.nombre,
        descripcion: cable.descripcion || 'Cableado UTP para video y energía',
        cantidad: 1,
        precioUnit: Number(cable.precioVenta),
        role: 'Cableado UTP',
      });
    } else {
      warnings.push('No se encontró bobina/cable UTP en el catálogo.');
    }

    return { items, warnings };
  }

  private buildSummary(
    req: ParsedRequirements,
    items: DraftQuoteItem[],
    engine: 'gemini' | 'local-cctv-engine',
  ): string {
    const prodCount = items.filter((i) => i.tipo === 'PRODUCTO').length;
    const servCount = items.filter((i) => i.tipo === 'SERVICIO').length;
    return `Propuesta armada (${engine === 'gemini' ? 'IA Gemini + Catálogo' : 'Motor CCTV + Catálogo'}) para ${req.cameraCount} cámaras${req.resolution ? ` ${req.resolution}` : ''} con grabador de ${req.channels} canales (${req.technology})${req.brand ? ` marca ${req.brand}` : ''}: ${prodCount} líneas de equipos/accesorios reales de tu base de datos y ${servCount} de instalación.`;
  }
}
