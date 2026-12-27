import { Injectable } from '@nestjs/common';
import {
  CatalogProduct,
  DraftQuoteItem,
  ParsedRequirements,
  SolutionDesign,
  ValidationResult,
} from '../../domain/cctv-agent.types';
import { CatalogSelectorService } from './catalog-selector.service';

@Injectable()
export class QuoteValidatorService {
  constructor(private readonly selector: CatalogSelectorService) {}

  validate(
    items: DraftQuoteItem[],
    catalog: CatalogProduct[],
    req: ParsedRequirements,
    design: SolutionDesign,
  ): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    const catalogMap = new Map(catalog.map((p) => [p.id, p]));
    const seenIds = new Set<string>();

    let cameraTotalQty = 0;
    let recorder: CatalogProduct | null = null;
    let hasSwitchPoe = false;

    for (const item of items) {
      if (item.cantidad <= 0) {
        errors.push(`Cantidad inválida (${item.cantidad}) en "${item.nombre}".`);
      }

      if (item.tipo === 'PRODUCTO') {
        if (!item.productoId || !catalogMap.has(item.productoId)) {
          errors.push(
            `El producto "${item.nombre}" no existe o no está activo en el catálogo.`,
          );
          continue;
        }
        if (seenIds.has(item.productoId)) {
          errors.push(`Producto duplicado en la cotización: "${item.nombre}".`);
        }
        seenIds.add(item.productoId);

        const prod = catalogMap.get(item.productoId)!;
        const catalogPrice = Number(prod.precioVenta);
        if (Math.abs(item.precioUnit - catalogPrice) > 0.01) {
          errors.push(
            `El precio de "${item.nombre}" no coincide con el catálogo.`,
          );
        }
        if (catalogPrice === 0) {
          warnings.push(
            `El producto "${prod.nombre}" tiene precio $0 en el catálogo; verifica su precio comercial.`,
          );
        }
        if (prod.stock <= 0) {
          warnings.push(`"${prod.nombre}" tiene stock 0 en inventario.`);
        } else if (prod.stock < item.cantidad) {
          warnings.push(
            `Stock insuficiente de "${prod.nombre}": disponibles ${prod.stock}, requeridos ${item.cantidad}.`,
          );
        }

        if (item.role.startsWith('Cámaras')) {
          cameraTotalQty += item.cantidad;
        }
        if (item.role === 'Grabador') {
          recorder = prod;
        }
        if (item.role === 'Switch PoE') {
          hasSwitchPoe = true;
        }
      }
    }

    if (cameraTotalQty === 0) {
      errors.push(
        'No se encontraron cámaras compatibles activas en el catálogo para los requerimientos solicitados.',
      );
    }

    if (design.requiresRecorder) {
      if (!recorder) {
        errors.push(
          `No existe un grabador (${req.technology === 'IP' ? 'NVR' : 'DVR/XVR'}) compatible de al menos ${req.channels} canales en el catálogo.`,
        );
      } else {
        const ch = this.selector.extractChannels(recorder);
        if (ch !== null && ch < req.cameraCount) {
          errors.push(
            `Incompatibilidad crítica: el grabador "${recorder.nombre}" tiene ${ch} canales y se requieren ${req.cameraCount} cámaras.`,
          );
        }
        if (
          req.technology === 'IP' &&
          hasSwitchPoe &&
          this.selector.hasIntegratedPoe(recorder)
        ) {
          errors.push(
            'Redundancia detectada: se incluyó Switch PoE adicional aunque el NVR ya tiene PoE integrado.',
          );
        }
      }
    }

    if (req.onlyEquipment) {
      const forbidden = items.some(
        (i) =>
          i.tipo === 'SERVICIO' ||
          ['Video Balun', 'Alimentación', 'Cajas de Paso', 'Cableado UTP'].includes(
            i.role,
          ),
      );
      if (forbidden) {
        errors.push(
          'La solicitud es de "solo equipos" pero se incluyeron materiales o instalación.',
        );
      }
    }

    if (req.budgetMax && req.budgetMax > 0) {
      const total = items.reduce(
        (acc, it) => acc + it.cantidad * it.precioUnit,
        0,
      );
      if (total > req.budgetMax) {
        warnings.push(
          `El total estimado ($${total.toLocaleString('es-CO')}) supera el presupuesto indicado ($${req.budgetMax.toLocaleString('es-CO')}).`,
        );
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }
}
