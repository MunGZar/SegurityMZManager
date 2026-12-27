import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../prisma/prisma.service';
import {
  CabinetType,
  CatalogProduct,
  DraftQuoteItem,
  HistoricalInsights,
  ParsedRequirements,
  QualityTier,
  SolutionDesign,
} from '../../domain/cctv-agent.types';

export interface SelectionResult<T = CatalogProduct> {
  product: T | null;
  warning?: string;
}

@Injectable()
export class CatalogSelectorService {
  constructor(private readonly prisma: PrismaService) {}

  async loadCatalogAndHistory(): Promise<{
    catalog: CatalogProduct[];
    history: HistoricalInsights;
    popularityMap: Map<string, number>;
  }> {
    const [catalog, recentDetails, analyzedQuotations] = await Promise.all([
      this.prisma.producto.findMany({
        where: { activo: true, deletedAt: null },
        select: {
          id: true,
          codigoInterno: true,
          referencia: true,
          nombre: true,
          modelo: true,
          descripcion: true,
          precioVenta: true,
          stock: true,
          resolucion: true,
          tecnologia: true,
          tipo: true,
          lente: true,
          audio: true,
          visionNocturna: true,
          alimentacion: true,
          proteccionIP: true,
          marca: { select: { nombre: true } },
          categoria: { select: { nombre: true } },
        },
      }),
      this.prisma.cotizacionDetalle.findMany({
        where: {
          productoId: { not: null },
          cotizacion: { deletedAt: null },
        },
        select: { productoId: true },
        take: 500,
      }),
      this.prisma.cotizacion.count({ where: { deletedAt: null } }),
    ]);

    const popularityMap = new Map<string, number>();
    for (const det of recentDetails) {
      if (det.productoId) {
        popularityMap.set(
          det.productoId,
          (popularityMap.get(det.productoId) || 0) + 1,
        );
      }
    }

    const topProductIds = [...popularityMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([id]) => id);

    return {
      catalog,
      history: { analyzedQuotations, topProductIds },
      popularityMap,
    };
  }

  buildSearchText(p: CatalogProduct): string {
    return `${p.nombre} ${p.codigoInterno} ${p.referencia || ''} ${p.modelo || ''} ${p.resolucion || ''} ${p.tecnologia || ''} ${p.tipo || ''} ${p.proteccionIP || ''} ${p.visionNocturna || ''} ${p.alimentacion || ''} ${p.descripcion || ''}`.toLowerCase();
  }

  extractChannels(p: CatalogProduct): number | null {
    const txt = this.buildSearchText(p);
    const explicit = txt.match(/\b(4|8|16|32)\s*(?:ch|canales)\b/);
    if (explicit) return Number(explicit[1]);

    const modelMatch = txt.match(/-(?:7[12]|xvr\d[a-z0-9]|nvr\d{2})(04|08|16|32)/i);
    if (modelMatch) return Number(modelMatch[1]);

    const standalone = txt.match(/\b(4|8|16|32)\b/);
    return standalone ? Number(standalone[1]) : null;
  }

  extractResolutionMp(p: CatalogProduct): number {
    const txt = `${p.resolucion || ''} ${p.nombre} ${p.modelo || ''}`.toLowerCase();
    if (/\b32\s*mp|\b8k\b/.test(txt)) return 32;
    if (/\b12\s*mp/.test(txt)) return 12;
    if (/\b8\s*mp|\b4k\b/.test(txt)) return 8;
    if (/\b6\s*mp/.test(txt)) return 6;
    if (/\b5\s*mp|\b3k\b/.test(txt)) return 5;
    if (/\b4\s*mp|\b2k\b/.test(txt)) return 4;
    if (/\b3\s*mp/.test(txt)) return 3;
    if (/\b2\s*mp|\b1080p?\b/.test(txt)) return 2;
    if (/\b1\s*mp|\b720p?\b/.test(txt)) return 1;
    return 0;
  }

  hasIntegratedPoe(recorder: CatalogProduct): boolean {
    const txt = this.buildSearchText(recorder);
    return /\bpoe\b|\/p\b|\d+p\b/.test(txt) && !/\bsin\s+poe\b/.test(txt);
  }

  private sortByTier(
    tier: QualityTier,
    popularityMap: Map<string, number>,
  ) {
    return (
      a: { p: CatalogProduct; score: number; mp?: number },
      b: { p: CatalogProduct; score: number; mp?: number },
    ) => {
      const priceA = Number(a.p.precioVenta) || Number.MAX_SAFE_INTEGER;
      const priceB = Number(b.p.precioVenta) || Number.MAX_SAFE_INTEGER;
      const popA = popularityMap.get(a.p.id) || 0;
      const popB = popularityMap.get(b.p.id) || 0;

      if (tier === 'ECONOMICA') {
        if (Math.abs(b.score - a.score) >= 20) return b.score - a.score;
        return priceA - priceB || b.score - a.score;
      }
      if (tier === 'PREMIUM') {
        const mpDiff = (b.mp || 0) - (a.mp || 0);
        if (mpDiff !== 0) return mpDiff;
        if (b.score !== a.score) return b.score - a.score;
        return priceB - priceA;
      }
      // RECOMENDADA: equilibrio entre score técnico, popularidad histórica y precio
      const totalA = a.score + Math.min(popA * 3, 15);
      const totalB = b.score + Math.min(popB * 3, 15);
      if (totalB !== totalA) return totalB - totalA;
      return priceA - priceB;
    };
  }

  selectRecorder(
    catalog: CatalogProduct[],
    req: ParsedRequirements,
    tier: QualityTier,
    popularityMap: Map<string, number>,
  ): SelectionResult {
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
        const ch = this.extractChannels(p);
        if (ch !== null && ch < req.channels) {
          return { p, ch, mp: 0, score: -1 };
        }

        let score = 0;
        if (ch === req.channels) score += 60;
        else if (ch !== null && ch > req.channels)
          score += 35 - (ch - req.channels);
        else score += 10;

        if (req.brand && brandName.includes(req.brand.toLowerCase())) {
          score += 25;
        }
        const mp = this.extractResolutionMp(p);
        if (req.resolution) {
          const targetMp = parseInt(req.resolution, 10) || 0;
          if (mp >= targetMp) score += 20;
        }
        if (isIp && this.hasIntegratedPoe(p) && tier !== 'ECONOMICA') {
          score += 10;
        }
        if (p.stock > 0) score += 10;
        if (Number(p.precioVenta) > 0) score += 5;

        return { p, ch, mp, score };
      })
      .filter((x) => x.score >= 30)
      .sort(this.sortByTier(tier, popularityMap));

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

  selectCamera(
    catalog: CatalogProduct[],
    req: ParsedRequirements,
    tier: QualityTier,
    popularityMap: Map<string, number>,
    overrideCabinet?: CabinetType,
    excludeIds?: Set<string>,
  ): CatalogProduct | null {
    const isWifi = req.technology === 'WIFI';
    const isIp = req.technology === 'IP';
    const targetCabinet = overrideCabinet ?? req.cabinetType;
    const targetResolution =
      req.resolution ||
      (tier === 'PREMIUM' ? '5MP' : tier === 'ECONOMICA' ? '2MP' : null);

    const candidates = catalog.filter((p) => {
      if (excludeIds?.has(p.id)) return false;
      const cat = (p.categoria?.nombre || '').toLowerCase();
      return cat.includes('cámaras') || cat.includes('camaras');
    });

    const scored = candidates
      .map((p) => {
        const txt = this.buildSearchText(p);
        const cat = (p.categoria?.nombre || '').toLowerCase();
        const techField = (p.tecnologia || '').toLowerCase();
        const tipoField = (p.tipo || '').toLowerCase();
        const brandName = (p.marca?.nombre || '').toLowerCase();

        const looksWifi =
          cat.includes('wifi') ||
          techField.includes('wifi') ||
          /\bwi-?fi\b/.test(txt);
        const looksIp =
          !looksWifi &&
          (techField.includes('ip') || /\bip\b|ipc-|ds-2cd|poe/.test(txt));
        const looksAnalog = !looksWifi && !looksIp;

        // Compatibilidad estricta de tecnología
        if (isWifi && !looksWifi) return { p, mp: 0, score: -100 };
        if (isIp && !looksIp) return { p, mp: 0, score: -100 };
        if (!isWifi && !isIp && !looksAnalog) return { p, mp: 0, score: -100 };

        let score = 40;
        const mp = this.extractResolutionMp(p);

        if (targetResolution) {
          const targetMp = parseInt(targetResolution, 10) || 2;
          if (mp === targetMp) score += 45;
          else if (mp > targetMp) score += tier === 'PREMIUM' ? 40 : 20;
          else if (mp > 0) score += 5;
        } else {
          score += 10 + mp * 2;
        }

        if (req.brand && brandName.includes(req.brand.toLowerCase())) {
          score += 25;
        }

        if (targetCabinet) {
          if (
            tipoField.includes(targetCabinet.toLowerCase()) ||
            txt.includes(targetCabinet.toLowerCase())
          ) {
            score += 20;
          }
          if (
            targetCabinet === 'BALA' &&
            /\bip6[678]\b/.test(txt)
          ) {
            score += 10;
          }
        }

        if (tier === 'PREMIUM' && /colorvu|full\s*color|darkfighter|wdr|micr[oó]fono|audio/.test(txt)) {
          score += 15;
        }

        if (p.stock >= req.cameraCount) score += 15;
        else if (p.stock > 0) score += 5;
        if (Number(p.precioVenta) > 0) score += 5;

        return { p, mp, score };
      })
      .filter((x) => x.score > 0)
      .sort(this.sortByTier(tier, popularityMap));

    return scored[0]?.p ?? null;
  }

  selectStorage(
    catalog: CatalogProduct[],
    recommendedTb: number,
    isWifi: boolean,
  ): SelectionResult {
    if (isWifi) {
      const microSd = catalog
        .filter((p) => {
          const txt = this.buildSearchText(p);
          return /\bmicro\s*sd\b/.test(txt);
        })
        .sort(
          (a, b) =>
            Number(Number(b.precioVenta) > 0) -
              Number(Number(a.precioVenta) > 0) ||
            Number(a.precioVenta) - Number(b.precioVenta),
        )[0];

      return microSd
        ? { product: microSd }
        : {
            product: null,
            warning: 'No se encontró memoria MicroSD activa para cámaras Wi-Fi.',
          };
    }

    const candidates = catalog.filter((p) => {
      const cat = (p.categoria?.nombre || '').toLowerCase();
      const txt = this.buildSearchText(p);
      if (/videoportero|vth|monitor|micro\s*sd|sd\s*card/.test(txt)) {
        return false;
      }
      return (
        cat.includes('almacenamiento') ||
        /\b(?:disco\s*duro|hdd|purple|skyhawk)\b/.test(txt)
      );
    });

    const scored = candidates
      .map((p) => {
        const txt = this.buildSearchText(p);
        const tbMatch = txt.match(/\b(\d+)\s*tb\b/);
        const capTb = tbMatch ? Number(tbMatch[1]) : null;
        let score = 0;

        if (capTb === recommendedTb) score += 60;
        else if (capTb !== null && capTb > recommendedTb)
          score += 40 - (capTb - recommendedTb) * 2;
        else if (capTb !== null) score += 15;

        if (/purple|skyhawk|vigilancia|surveillance/.test(txt)) score += 20;
        if (Number(p.precioVenta) > 0) score += 10;
        if (p.stock > 0) score += 5;

        return { p, capTb, score };
      })
      .sort(
        (a, b) =>
          b.score - a.score ||
          Number(a.p.precioVenta) - Number(b.p.precioVenta),
      );

    const best = scored[0];
    if (!best) return { product: null };

    if (best.capTb !== null && best.capTb < recommendedTb) {
      return {
        product: best.p,
        warning: `Capacidad insuficiente para los días solicitados: se requieren ~${recommendedTb}TB y el mayor disponible en catálogo es de ${best.capTb}TB.`,
      };
    }
    if (best.capTb !== null && best.capTb > recommendedTb) {
      return {
        product: best.p,
        warning: `No hay disco exacto de ${recommendedTb}TB; se seleccionó el siguiente compatible de ${best.capTb}TB.`,
      };
    }
    return { product: best.p };
  }

  selectAccessories(
    catalog: CatalogProduct[],
    req: ParsedRequirements,
    design: SolutionDesign,
    recorder: CatalogProduct | null,
  ): { items: DraftQuoteItem[]; warnings: string[] } {
    const items: DraftQuoteItem[] = [];
    const warnings: string[] = [];
    const cams = req.cameraCount;

    if (!req.includeAccessories || req.onlyEquipment) {
      return { items, warnings };
    }

    const findBest = (keywords: RegExp, avoid?: RegExp) =>
      catalog
        .filter((p) => {
          const txt = this.buildSearchText(p);
          return keywords.test(txt) && (!avoid || !avoid.test(txt));
        })
        .sort(
          (a, b) =>
            Number(Number(b.precioVenta) > 0) -
              Number(Number(a.precioVenta) > 0) ||
            Number(b.stock > 0) - Number(a.stock > 0) ||
            Number(a.precioVenta) - Number(b.precioVenta),
        )[0] ?? null;

    if (design.requiresBaluns) {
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
          justification: `1 par por cámara analógica (${cams} unidades).`,
        });
      } else {
        warnings.push('No se encontró Video Balun activo en el catálogo.');
      }
    }

    if (design.requires12vPsu) {
      const fuente = findBest(
        /\bfuente\b.*\b12\s*v|\badaptador\b.*\b12\s*v|\b12v\b.*\b(?:1a|2a)\b|psu-12v/i,
      );
      if (fuente) {
        items.push({
          productoId: fuente.id,
          tipo: 'PRODUCTO',
          nombre: fuente.nombre,
          descripcion:
            fuente.descripcion || 'Fuente de alimentación regulada 12V',
          cantidad: cams,
          precioUnit: Number(fuente.precioVenta),
          role: 'Alimentación',
          justification: `Alimentación 12V DC dedicada para ${cams} cámaras.`,
        });
      } else {
        warnings.push('No se encontró fuente 12V en el catálogo.');
      }
    }

    if (design.requiresSwitchPoe) {
      const recorderHasPoe = Boolean(
        recorder && this.hasIntegratedPoe(recorder),
      );
      if (!recorderHasPoe) {
        const poeCandidates = catalog
          .filter((p) => {
            const cat = (p.categoria?.nombre || '').toLowerCase();
            const txt = this.buildSearchText(p);
            if (cat.includes('cámaras') || cat.includes('camaras')) return false;
            return /\bswitch\b.*\bpoe\b|\bpoe\b.*\bswitch\b|^ds-3[et]\d+.*p/i.test(
              txt,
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

        const poeSwitch = poeCandidates[0]?.p;
        if (poeSwitch) {
          items.push({
            productoId: poeSwitch.id,
            tipo: 'PRODUCTO',
            nombre: poeSwitch.nombre,
            descripcion: poeSwitch.descripcion || 'Switch PoE para cámaras IP',
            cantidad: 1,
            precioUnit: Number(poeSwitch.precioVenta),
            role: 'Switch PoE',
            justification: `NVR sin PoE integrado; se agrega Switch PoE con capacidad >= ${cams} puertos.`,
          });
        } else {
          warnings.push(
            `El NVR no especifica PoE integrado y no se encontró Switch PoE con ${cams}+ puertos en catálogo.`,
          );
        }
      }
    }

    if (design.requiresJunctionBoxes) {
      const boxQty =
        req.environment === 'MIXED' && req.outdoorCount > 0
          ? req.outdoorCount
          : cams;
      const caja = findBest(/\bcaja\s*(?:de\s*)?paso\b|\bcaja\s*estanca\b/);
      if (caja) {
        items.push({
          productoId: caja.id,
          tipo: 'PRODUCTO',
          nombre: caja.nombre,
          descripcion:
            caja.descripcion || 'Protección de conexiones y baluns',
          cantidad: boxQty,
          precioUnit: Number(caja.precioVenta),
          role: 'Cajas de Paso',
          justification: `Protección de empalmes para ${boxQty} cámaras.`,
        });
      }
    }

    if (design.requiresUtpCable) {
      const cable = findBest(
        /\bcable\b.*\butp\b|\bbobina\b.*\butp\b|\bcat\s*[56]e?\b/,
        /\bpatch\s*cord\b|\bconvertidor\b/,
      );
      if (cable) {
        const cableTxt = this.buildSearchText(cable);
        const isMixedUnit =
          /\bbobina\b/i.test(cableTxt) && /\bmetro\b/i.test(cableTxt);
        const isByMeterOnly =
          /\b(?:por\s*metro|mts)\b/i.test(cableTxt) &&
          !/\bbobina|305\s*m\b/i.test(cableTxt);
        const cableQty = isByMeterOnly
          ? cams * 20
          : Math.max(1, Math.ceil(cams / 12));
        if (isMixedUnit) {
          warnings.push(
            `El cable "${cable.nombre}" mezcla "Bobina / Metro" en su descripción; se asignó ${cableQty} unidad(es) tipo bobina.`,
          );
        }
        items.push({
          productoId: cable.id,
          tipo: 'PRODUCTO',
          nombre: cable.nombre,
          descripcion: cable.descripcion || 'Cableado UTP para video y energía',
          cantidad: cableQty,
          precioUnit: Number(cable.precioVenta),
          role: 'Cableado UTP',
          justification: isByMeterOnly
            ? `Estimado de 20m por cámara (${cableQty}m).`
            : `${cableQty} bobina(s) para ${cams} cámaras.`,
        });
      } else {
        warnings.push('No se encontró bobina/cable UTP en el catálogo.');
      }
    }

    return { items, warnings };
  }
}
