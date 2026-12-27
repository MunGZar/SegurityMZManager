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

interface CatalogProduct {
  id: string;
  codigoInterno: string;
  nombre: string;
  modelo: string | null;
  descripcion: string | null;
  precioVenta: unknown;
  stock: number;
  resolucion: string | null;
  tecnologia: string | null;
  tipo: string | null;
  marca: { nombre: string } | null;
  categoria: { nombre: string } | null;
}

const STANDARD_CHANNELS = [4, 8, 16, 32] as const;

@Injectable()
export class AiQuotationAgentService {
  private readonly logger = new Logger(AiQuotationAgentService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async generateQuoteDraft(prompt: string, preferredBrand?: string) {
    const [{ requirements, engine }, catalog] = await Promise.all([
      this.skillParseRequirements(prompt, preferredBrand),
      this.prisma.producto.findMany({
        where: { activo: true, deletedAt: null },
        select: {
          id: true,
          codigoInterno: true,
          nombre: true,
          modelo: true,
          descripcion: true,
          precioVenta: true,
          stock: true,
          resolucion: true,
          tecnologia: true,
          tipo: true,
          marca: { select: { nombre: true } },
          categoria: { select: { nombre: true } },
        },
      }),
    ]);

    const items: DraftQuoteItem[] = [];
    const warnings: string[] = [];

    // 1. Grabador (DVR/XVR o NVR) con fallback a capacidad superior si no hay exacto
    const recorderResult = this.skillFindRecorder(catalog, requirements);
    if (recorderResult.product) {
      const rec = recorderResult.product;
      items.push({
        productoId: rec.id,
        tipo: 'PRODUCTO',
        nombre: rec.nombre,
        descripcion:
          rec.descripcion ||
          `${rec.marca?.nombre || ''} ${rec.codigoInterno}`.trim(),
        cantidad: 1,
        precioUnit: Number(rec.precioVenta),
        role: 'Grabador',
      });
      if (recorderResult.warning) warnings.push(recorderResult.warning);
      if (rec.stock <= 0) {
        warnings.push(`El grabador "${rec.nombre}" figura con stock 0.`);
      }
    } else {
      warnings.push(
        `No se encontró un ${requirements.technology === 'IP' ? 'NVR' : 'DVR/XVR'} activo de al menos ${requirements.channels} canales.`,
      );
    }

    // 2. Cámaras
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
      if (camera.stock < requirements.cameraCount) {
        warnings.push(
          `Stock insuficiente de "${camera.nombre}": disponibles ${camera.stock}, requeridas ${requirements.cameraCount}.`,
        );
      }
    } else {
      warnings.push(
        `No se encontró una cámara activa${requirements.resolution ? ` de ${requirements.resolution}` : ''} (${requirements.technology}).`,
      );
    }

    // 3. Almacenamiento (Disco Duro)
    const hddResult = this.skillFindStorage(catalog, requirements.storageTb);
    if (hddResult.product) {
      const hdd = hddResult.product;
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
      if (hddResult.warning) warnings.push(hddResult.warning);
    } else {
      warnings.push('No se encontró disco duro activo en el catálogo.');
    }

    // 4. Accesorios de instalación desde la BD
    if (requirements.includeAccessories) {
      const recorderHasPoe = Boolean(
        recorderResult.product &&
          requirements.technology === 'IP' &&
          /\bpoe\b/i.test(this.buildSearchText(recorderResult.product)),
      );
      const accessories = this.skillFindAccessories(
        catalog,
        requirements,
        recorderHasPoe,
      );
      items.push(...accessories.items);
      warnings.push(...accessories.warnings);
    }

    // 5. Mano de obra / Instalación
    if (requirements.includeInstallation) {
      const cams = requirements.cameraCount;
      const unitInstallPrice =
        requirements.cabinetType === 'PTZ'
          ? 75000
          : requirements.technology === 'IP'
            ? 55000
            : 45000;
      items.push({
        tipo: 'SERVICIO',
        nombre: `Instalación y puesta en marcha (${cams} ${cams === 1 ? 'cámara' : 'cámaras'})`,
        descripcion:
          'Montaje físico de cámaras, ponchado/conectores, ajuste de ángulos, configuración de grabador, grabación y acceso remoto en app móvil.',
        cantidad: cams,
        precioUnit: unitInstallPrice,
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

  private buildSearchText(p: CatalogProduct): string {
    return `${p.nombre} ${p.codigoInterno} ${p.modelo || ''} ${p.resolucion || ''} ${p.tecnologia || ''} ${p.tipo || ''} ${p.descripcion || ''}`.toLowerCase();
  }

  private normalizeChannels(count: number): number {
    for (const ch of STANDARD_CHANNELS) {
      if (count <= ch) return ch;
    }
    return 32;
  }

  private computeRecommendedStorageTb(
    cameraCount: number,
    resolution: string | null,
  ): number {
    const mp = resolution ? parseInt(resolution, 10) || 2 : 2;
    if (cameraCount >= 16 && mp >= 4) return 4;
    if (cameraCount >= 8 || (cameraCount >= 6 && mp >= 5)) return 2;
    return 1;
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
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `Extrae requerimientos técnicos de CCTV en JSON estricto con llaves: cameraCount (number), channels (4|8|16|32), resolution ("2MP"|"4MP"|"5MP"|"8MP"|null), technology ("IP"|"ANALOG"), brand (string|null), cabinetType ("DOMO"|"BALA"|"PTZ"|null), storageTb (number), includeAccessories (boolean), includeInstallation (boolean). Solicitud: "${prompt}"${preferredBrand ? ` Marca preferida: ${preferredBrand}` : ''}`,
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
      const resolution = parsed.resolution ?? fallback.resolution;

      return {
        engine: 'gemini',
        requirements: {
          cameraCount,
          channels,
          resolution,
          technology: parsed.technology === 'IP' ? 'IP' : fallback.technology,
          brand: preferredBrand?.trim() || parsed.brand || fallback.brand,
          cabinetType: parsed.cabinetType ?? fallback.cabinetType,
          storageTb:
            parsed.storageTb && Number(parsed.storageTb) > 0
              ? Number(parsed.storageTb)
              : this.computeRecommendedStorageTb(cameraCount, resolution),
          includeAccessories:
            parsed.includeAccessories ?? fallback.includeAccessories,
          includeInstallation:
            parsed.includeInstallation ?? fallback.includeInstallation,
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
    let channels = chMatch ? this.normalizeChannels(Number(chMatch[1])) : 4;

    const camMatch = text.match(/(\d+)\s*(?:camaras|cámaras|cam|domos|balas)/);
    const cameraCount = camMatch ? Math.max(1, Number(camMatch[1])) : channels;
    if (cameraCount > channels) {
      channels = this.normalizeChannels(cameraCount);
    }

    let resolution: string | null = null;
    if (/\b(?:8\s*mp|8\s*mpx|4k)\b/.test(text)) resolution = '8MP';
    else if (/\b(?:5\s*mp|5\s*mpx|3k)\b/.test(text)) resolution = '5MP';
    else if (/\b(?:4\s*mp|4\s*mpx|2k)\b/.test(text)) resolution = '4MP';
    else if (/\b(?:2\s*mp|2\s*mpx|1080p?|full\s*hd|fhd)\b/.test(text))
      resolution = '2MP';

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
    if (text.includes('ptz')) cabinetType = 'PTZ';
    else if (text.includes('domo') || text.includes('interior'))
      cabinetType = 'DOMO';
    else if (
      text.includes('bala') ||
      text.includes('bullet') ||
      text.includes('exterior') ||
      text.includes('intemperie')
    )
      cabinetType = 'BALA';

    const tbMatch = text.match(/(\d+)\s*tb/);
    const storageTb = tbMatch
      ? Math.max(1, Number(tbMatch[1]))
      : this.computeRecommendedStorageTb(cameraCount, resolution);

    const onlyEquipment = /\bsolo\s+equipos\b/.test(text);
    const noInstall =
      onlyEquipment || /\bsin\s+instalaci[oó]n\b/.test(text);
    const noAccessories =
      onlyEquipment || /\bsin\s+accesorios\b/.test(text);

    return {
      cameraCount,
      channels,
      resolution,
      technology,
      brand,
      cabinetType,
      storageTb,
      includeAccessories: !noAccessories,
      includeInstallation: !noInstall,
    };
  }

  private extractChannelsFromProduct(p: CatalogProduct): number | null {
    const txt = this.buildSearchText(p);
    const explicit = txt.match(/\b(4|8|16|32)\s*(?:ch|canales)\b/);
    if (explicit) return Number(explicit[1]);

    const modelMatch = txt.match(/-(?:7[12]|xvr\d*)(04|08|16|32)/);
    if (modelMatch) return Number(modelMatch[1]);

    const standalone = txt.match(/\b(4|8|16|32)\b/);
    return standalone ? Number(standalone[1]) : null;
  }

  private skillFindRecorder(
    catalog: CatalogProduct[],
    req: ParsedRequirements,
  ): { product: CatalogProduct | null; warning?: string } {
    const isIp = req.technology === 'IP';
    const candidates = catalog.filter((p) => {
      const cat = (p.categoria?.nombre || '').toLowerCase();
      const txt = this.buildSearchText(p);
      if (isIp) return cat.includes('nvr') || /\bnvr\b/.test(txt);
      return (
        cat.includes('dvr') ||
        cat.includes('xvr') ||
        /\b(?:dvr|xvr|xdvr)\b/.test(txt)
      );
    });

    const scored = candidates
      .map((p) => {
        const txt = this.buildSearchText(p);
        const brandName = (p.marca?.nombre || '').toLowerCase();
        const ch = this.extractChannelsFromProduct(p);
        if (ch !== null && ch < req.channels) {
          return { p, ch, score: -1 };
        }

        let score = 0;
        if (ch === req.channels) score += 60;
        else if (ch !== null && ch > req.channels) score += 35 - (ch - req.channels);
        else score += 10;

        if (req.brand && brandName.includes(req.brand.toLowerCase()))
          score += 25;
        if (req.resolution) {
          const mp = req.resolution.replace('MP', '');
          if (new RegExp(`\\b${mp}\\s*mp`).test(txt)) score += 20;
        }
        if (p.stock > 0) score += 10;
        if (Number(p.precioVenta) > 0) score += 5;

        return { p, ch, score };
      })
      .filter((x) => x.score >= 30)
      .sort(
        (a, b) =>
          b.score - a.score ||
          Number(a.p.precioVenta) - Number(b.p.precioVenta),
      );

    const best = scored[0];
    if (!best) return { product: null };

    if (best.ch !== null && best.ch > req.channels) {
      return {
        product: best.p,
        warning: `No se encontró grabador exacto de ${req.channels} canales; se seleccionó uno compatible de ${best.ch} canales.`,
      };
    }
    return { product: best.p };
  }

  private skillFindCamera(
    catalog: CatalogProduct[],
    req: ParsedRequirements,
  ): CatalogProduct | null {
    const isIp = req.technology === 'IP';
    const candidates = catalog.filter((p) => {
      const cat = (p.categoria?.nombre || '').toLowerCase();
      return cat.includes('cámaras') || cat.includes('camaras');
    });

    const scored = candidates
      .map((p) => {
        const txt = this.buildSearchText(p);
        const techField = (p.tecnologia || '').toLowerCase();
        const resField = (p.resolucion || '').toLowerCase();
        const tipoField = (p.tipo || '').toLowerCase();
        const brandName = (p.marca?.nombre || '').toLowerCase();
        let score = 0;

        const looksIp =
          techField.includes('ip') || /\bip\b|ipc-|ds-2cd|poe/.test(txt);
        if (isIp && looksIp) score += 35;
        else if (!isIp && !looksIp) score += 35;
        else score -= 25;

        if (req.resolution) {
          const mp = req.resolution.replace('MP', '');
          const resRegex = new RegExp(`\\b${mp}\\s*(?:mp|mpx|megapixel)`);
          if (resRegex.test(resField) || resRegex.test(txt)) {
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
        if (
          req.cabinetType &&
          (tipoField.includes(req.cabinetType.toLowerCase()) ||
            txt.includes(req.cabinetType.toLowerCase()))
        ) {
          score += 15;
        }
        if (p.stock >= req.cameraCount) score += 15;
        else if (p.stock > 0) score += 5;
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

  private skillFindStorage(
    catalog: CatalogProduct[],
    storageTb: number,
  ): { product: CatalogProduct | null; warning?: string } {
    const candidates = catalog.filter((p) => {
      const cat = (p.categoria?.nombre || '').toLowerCase();
      const txt = this.buildSearchText(p);
      return (
        (cat.includes('almacenamiento') ||
          /\b(?:disco|hdd|purple|skyhawk)\b/.test(txt)) &&
        !/micro\s*sd|sd\s*card/.test(txt)
      );
    });

    const scored = candidates
      .map((p) => {
        const txt = this.buildSearchText(p);
        const tbMatch = txt.match(/\b(\d+)\s*tb\b/);
        const capTb = tbMatch ? Number(tbMatch[1]) : null;
        let score = 0;

        if (capTb === storageTb) score += 60;
        else if (capTb !== null && capTb > storageTb)
          score += 35 - (capTb - storageTb) * 2;
        else if (capTb !== null) score += 10;

        if (/purple|skyhawk|vigilancia|surveillance/.test(txt)) score += 20;
        if (p.stock > 0) score += 10;
        return { p, capTb, score };
      })
      .sort(
        (a, b) =>
          b.score - a.score ||
          Number(a.p.precioVenta) - Number(b.p.precioVenta),
      );

    const best = scored[0];
    if (!best) return { product: null };

    if (best.capTb !== null && best.capTb !== storageTb) {
      return {
        product: best.p,
        warning: `No se encontró disco de ${storageTb}TB; se seleccionó uno de ${best.capTb}TB.`,
      };
    }
    return { product: best.p };
  }

  private skillFindAccessories(
    catalog: CatalogProduct[],
    req: ParsedRequirements,
    recorderHasPoe: boolean,
  ) {
    const items: DraftQuoteItem[] = [];
    const warnings: string[] = [];
    const cams = req.cameraCount;

    const findBest = (keywords: RegExp, avoid?: RegExp) =>
      catalog
        .filter((p) => {
          const txt = this.buildSearchText(p);
          return (
            keywords.test(txt) &&
            (!avoid || !avoid.test(txt)) &&
            Number(p.precioVenta) > 0
          );
        })
        .sort(
          (a, b) =>
            Number(b.stock > 0) - Number(a.stock > 0) ||
            Number(a.precioVenta) - Number(b.precioVenta),
        )[0] ?? null;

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
    } else if (!recorderHasPoe) {
      const poeCandidates = catalog
        .filter((p) => {
          const txt = this.buildSearchText(p);
          return (
            /\bswitch\b.*\bpoe\b|\bpoe\b.*\bswitch\b/.test(txt) &&
            Number(p.precioVenta) > 0
          );
        })
        .map((p) => {
          const txt = this.buildSearchText(p);
          const portsMatch = txt.match(/\b(\d+)\s*(?:puertos|ports|p)\b/);
          const ports = portsMatch ? Number(portsMatch[1]) : 8;
          return { p, ports };
        })
        .filter((x) => x.ports >= cams)
        .sort(
          (a, b) =>
            a.ports - b.ports ||
            Number(a.p.precioVenta) - Number(b.p.precioVenta),
        );

      const poeSwitch = poeCandidates[0]?.p ?? findBest(/\bswitch\b.*\bpoe\b|\bpoe\b.*\bswitch\b/);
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
      } else {
        warnings.push(
          `El NVR no especifica PoE integrado y no se encontró Switch PoE para ${cams} cámaras.`,
        );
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
      const cableTxt = this.buildSearchText(cable);
      const isByMeter = /\b(?:metro|mts|por\s*metro)\b/.test(cableTxt) && !/\bbobina|305\s*m\b/.test(cableTxt);
      const cableQty = isByMeter ? cams * 20 : Math.max(1, Math.ceil(cams / 12));
      items.push({
        productoId: cable.id,
        tipo: 'PRODUCTO',
        nombre: cable.nombre,
        descripcion: cable.descripcion || 'Cableado UTP para video y energía',
        cantidad: cableQty,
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
    return `Propuesta armada (${engine === 'gemini' ? 'IA Gemini + Catálogo' : 'Motor CCTV + Catálogo'}) para ${req.cameraCount} cámaras${req.resolution ? ` ${req.resolution}` : ''} con grabador de ${req.channels} canales (${req.technology})${req.brand ? ` marca ${req.brand}` : ''} y ${req.storageTb}TB de almacenamiento: ${prodCount} líneas de equipos/accesorios reales y ${servCount} de instalación.`;
  }
}
