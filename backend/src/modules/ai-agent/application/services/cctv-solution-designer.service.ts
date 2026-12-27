import { Injectable } from '@nestjs/common';
import {
  ComponentRequirement,
  ParsedRequirements,
  QualityTier,
  SolutionDesign,
  StorageCalculation,
} from '../../domain/cctv-agent.types';

const BITRATE_MBPS_H265: Record<string, number> = {
  '2MP': 1.5,
  '3MP': 2.0,
  '4MP': 2.5,
  '5MP': 3.2,
  '6MP': 3.8,
  '8MP': 5.0,
};

@Injectable()
export class CctvSolutionDesignerService {
  calculateStorage(
    req: ParsedRequirements,
    tier: QualityTier,
  ): StorageCalculation {
    const effectiveResolution =
      req.resolution ||
      (tier === 'PREMIUM' ? '5MP' : tier === 'ECONOMICA' ? '2MP' : '4MP');
    const mpKey = `${parseInt(effectiveResolution, 10) || 2}MP`;
    const baseBitrate = BITRATE_MBPS_H265[mpKey] ?? 2.0;
    const fps = tier === 'ECONOMICA' ? 15 : 20;
    const fpsFactor = fps / 20;
    const bitrateMbpsPerCamera = Number((baseBitrate * fpsFactor).toFixed(2));
    const dutyCycleFactor = req.recordingMode === 'MOTION' ? 0.45 : 1.0;

    // Mbps -> GB/día = Mbps * 3600 * 24 / 8 / 1024 = Mbps * 10.546875
    const gbPerDayTotal =
      req.cameraCount * bitrateMbpsPerCamera * 10.546875 * dutyCycleFactor;
    const requiredGb = Math.round(gbPerDayTotal * req.storageDays);
    const requiredTb = Number((requiredGb / 1000).toFixed(2));

    let recommendedDiskTb = req.storageTb > 0 ? req.storageTb : 1;
    if (req.storageTb === 0) {
      if (requiredTb <= 1.1) recommendedDiskTb = 1;
      else if (requiredTb <= 2.2) recommendedDiskTb = 2;
      else if (requiredTb <= 4.3) recommendedDiskTb = 4;
      else if (requiredTb <= 6.4) recommendedDiskTb = 6;
      else recommendedDiskTb = 8;
    }

    return {
      cameraCount: req.cameraCount,
      resolution: mpKey,
      codec: 'H.265+',
      fps,
      bitrateMbpsPerCamera,
      days: req.storageDays,
      recordingMode: req.recordingMode,
      dutyCycleFactor,
      requiredGb,
      requiredTb,
      recommendedDiskTb,
    };
  }

  design(req: ParsedRequirements, tier: QualityTier): SolutionDesign {
    const storageCalculation = this.calculateStorage(req, tier);
    const assumptions = [...req.assumptions];
    const isWifi = req.technology === 'WIFI';
    const isIp = req.technology === 'IP';
    const isAnalog = req.technology === 'ANALOG';

    const requiresRecorder = !isWifi;
    const requiresSwitchPoe = isIp && req.includeAccessories;
    const requiresBaluns = isAnalog && req.includeAccessories;
    const requires12vPsu = isAnalog && req.includeAccessories;
    const requiresJunctionBoxes = !isWifi && req.includeAccessories;
    const requiresUtpCable = !isWifi && req.includeAccessories;

    const components: ComponentRequirement[] = [];

    if (requiresRecorder) {
      components.push({
        role: 'Grabador',
        required: true,
        quantity: 1,
        justification: `${isIp ? 'NVR' : 'DVR/XVR'} de al menos ${req.channels} canales compatible con ${req.cameraCount} cámaras ${req.technology}${req.remoteViewing ? ' y visualización móvil P2P' : ''}.`,
      });
    }

    if (req.environment === 'MIXED' && req.indoorCount > 0 && req.outdoorCount > 0) {
      components.push({
        role: 'Cámaras Interiores',
        required: true,
        quantity: req.indoorCount,
        justification: `${req.indoorCount} cámaras tipo Domo para interior (${storageCalculation.resolution}).`,
      });
      components.push({
        role: 'Cámaras Exteriores',
        required: true,
        quantity: req.outdoorCount,
        justification: `${req.outdoorCount} cámaras tipo Bala con protección intemperie IP66/IP67 (${storageCalculation.resolution}).`,
      });
    } else {
      components.push({
        role: 'Cámaras',
        required: true,
        quantity: req.cameraCount,
        justification: `${req.cameraCount} cámaras ${req.technology} (${storageCalculation.resolution}) para ${req.environment === 'OUTDOOR' ? 'exterior' : req.environment === 'INDOOR' ? 'interior' : 'uso general'}.`,
      });
    }

    components.push({
      role: 'Almacenamiento',
      required: true,
      quantity: isWifi ? req.cameraCount : 1,
      justification: isWifi
        ? `Tarjetas MicroSD de vigilancia (1 por cámara Wi-Fi) para grabación local.`
        : `Disco duro de videovigilancia ${storageCalculation.recommendedDiskTb}TB estimado para ${req.storageDays} días (${storageCalculation.requiredTb}TB requeridos en ${storageCalculation.codec}).`,
    });

    if (requiresBaluns) {
      components.push({
        role: 'Video Balun',
        required: true,
        quantity: req.cameraCount,
        justification: `1 par de video baluns por cámara analógica (${req.cameraCount} pares) para transmisión sobre UTP.`,
      });
    }

    if (requires12vPsu) {
      components.push({
        role: 'Alimentación',
        required: true,
        quantity: req.cameraCount,
        justification: `${req.cameraCount} fuentes reguladas 12V DC para alimentar cada cámara analógica.`,
      });
    }

    if (requiresSwitchPoe) {
      components.push({
        role: 'Switch PoE',
        required: false, // Opcional si el NVR ya trae PoE integrado
        quantity: 1,
        justification: `Switch PoE de al menos ${req.cameraCount} puertos para energía y datos de cámaras IP (se omite si el NVR incluye PoE integrado).`,
      });
    }

    if (requiresJunctionBoxes) {
      const boxQty =
        req.environment === 'MIXED' && req.outdoorCount > 0
          ? req.outdoorCount
          : req.cameraCount;
      components.push({
        role: 'Cajas de Paso',
        required: false,
        quantity: boxQty,
        justification: `Protección estanca de empalmes/baluns para ${boxQty} puntos de cámara.`,
      });
    }

    if (requiresUtpCable) {
      components.push({
        role: 'Cableado UTP',
        required: true,
        quantity: 1,
        justification: `Cableado UTP para interconexión de ${req.cameraCount} cámaras al grabador.`,
      });
    }

    if (req.includeInstallation) {
      components.push({
        role: 'Servicio de Instalación',
        required: true,
        quantity: req.cameraCount,
        justification: `Montaje, cableado, configuración de grabador${req.remoteViewing ? ' y acceso remoto en celular' : ''}.`,
      });
    }

    return {
      technology: req.technology,
      requiresRecorder,
      requiresSwitchPoe,
      requiresBaluns,
      requires12vPsu,
      requiresJunctionBoxes,
      requiresUtpCable,
      storageCalculation,
      components,
      assumptions,
    };
  }
}
