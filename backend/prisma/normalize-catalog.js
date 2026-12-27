/* eslint-disable no-console */
require('dotenv/config');
const { PrismaClient } = require('@prisma/client');
const { PrismaMariaDb } = require('@prisma/adapter-mariadb');

function createPrisma() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL is not defined');
  const url = new URL(databaseUrl);
  const sslParam =
    url.searchParams.get('ssl') ||
    url.searchParams.get('sslaccept') ||
    url.searchParams.get('ssl-mode') ||
    url.searchParams.get('sslmode');
  const useSsl = Boolean(
    sslParam && sslParam !== 'false' && sslParam !== 'disable',
  );
  const adapter = new PrismaMariaDb({
    host: url.hostname || 'localhost',
    port: url.port ? Number(url.port) : 3306,
    user: url.username || 'root',
    password: decodeURIComponent(url.password || ''),
    database: url.pathname.substring(1) || 'seguritymz_db',
    connectTimeout: 15000,
    acquireTimeout: 20000,
    allowPublicKeyRetrieval: true,
    ...(useSsl ? { ssl: { rejectUnauthorized: true } } : {}),
  });
  return new PrismaClient({ adapter });
}

// Datasheets oficiales verificados para referencias con nombres truncados/ambiguos
const OFFICIAL_OVERRIDES = {
  'DS-K6BC402TX-LR/M(O-STD)': {
    nombre: 'Torniquete Swing Gate Reconocimiento Facial + Lector M1 (DS-K6BC402TX-LR/M)',
    categoria: 'Control de Acceso y Porteros',
    resolucion: '2MP Dual-Lens',
    tecnologia: 'IP / Biométrico + M1',
    tipo: 'Torniquete Swing Gate',
    alimentacion: '100-240V AC',
  },
  'DS-K6BC402X-RS/M(O-STD)': {
    nombre: 'Torniquete Swing Gate Lector M1 Carril Derecho (DS-K6BC402X-RS/M)',
    categoria: 'Control de Acceso y Porteros',
    tecnologia: 'IP / Tarjeta M1',
    tipo: 'Torniquete Swing Gate',
    alimentacion: '100-240V AC',
  },
  'DS-K3B530-Dp90/2(NEU)': {
    nombre: 'Puerta Rápida / Torniquete Peatonal Motor Brushless 90cm (DS-K3B530-Dp90/2)',
    categoria: 'Control de Acceso y Porteros',
    tecnologia: 'Control de Acceso',
    tipo: 'Torniquete Peatonal',
    alimentacion: '100-240V AC',
  },
  'DS-K2220X(P)': {
    nombre: 'Controlador de Ascensor Pro hasta 128 Pisos Placa (DS-K2220X(P))',
    categoria: 'Control de Acceso y Porteros',
    tecnologia: 'TCP/IP + RS-485 + Wiegand',
    tipo: 'Controlador de Ascensor',
    alimentacion: '12V DC',
  },
  'DS-PHA48-EP(B)': {
    nombre: 'Panel de Alarma AX Hybrid Pro 48 Zonas (DS-PHA48-EP(B))',
    categoria: 'Alarmas',
    tecnologia: 'Híbrido (Cableado + Inalámbrico)',
    tipo: 'Panel de Alarma',
    alimentacion: '100-240V AC + Respaldo Batería',
  },
  'DS-PR1-WB(B)': {
    nombre: 'Repetidor de Señal Inalámbrico AX PRO (DS-PR1-WB(B))',
    categoria: 'Alarmas',
    tecnologia: 'Tri-X Inalámbrico 433MHz',
    tipo: 'Repetidor de Alarma',
    alimentacion: '100-240V AC + Batería respaldo',
  },
  'DS-PDC10AM-EG2-WB': {
    nombre: 'Detector PIR Cortina Exterior/Techo Inalámbrico AX PRO (DS-PDC10AM-EG2-WB)',
    categoria: 'Alarmas',
    tecnologia: 'Tri-X Inalámbrico',
    tipo: 'Detector PIR Cortina',
    proteccionIP: 'IP65',
    alimentacion: 'Batería CR123A',
  },
  'DS-PDPC12PF-EG2-WB(B)': {
    nombre: 'Detector PIRCAM Inalámbrico AX PRO Inmunidad 30kg (DS-PDPC12PF-EG2-WB)',
    categoria: 'Alarmas',
    resolucion: '640x480 (VGA)',
    tecnologia: 'Tri-X + CAM-X Inalámbrico',
    tipo: 'Sensor PIR con Cámara',
    alimentacion: 'Batería CR123A',
  },
  'DS-PDP18-EG2(B)': {
    nombre: 'Detector PIR Cableado 18m Inmunidad Mascotas 10kg (DS-PDP18-EG2(B))',
    categoria: 'Alarmas',
    tecnologia: 'Cableado',
    tipo: 'Sensor PIR',
    alimentacion: '9-16V DC',
  },
  'DS-PS1-I-WB(B)(O-STD)/Red': {
    nombre: 'Sirena Interior Inalámbrica AX PRO Roja (DS-PS1-I-WB)',
    categoria: 'Alarmas',
    tecnologia: 'Tri-X Inalámbrico',
    tipo: 'Sirena Interior',
    alimentacion: 'Batería CR123A / 12V DC',
  },
  'DS-3WF0FA-5AC/O': {
    nombre: 'Radio Enlace Inalámbrico Exterior 5GHz 867Mbps 1km (DS-3WF0FA-5AC/O)',
    categoria: 'Energía y Redes',
    tecnologia: '5GHz 802.11ac MIMO',
    tipo: 'Enlace Inalámbrico',
    alimentacion: 'PoE 802.3af / 12V DC',
    proteccionIP: 'IP65',
  },
  'DS-3T0506HP-E/HS': {
    nombre: 'Switch Industrial 4P PoE/Hi-PoE + 2P SFP Gigabit (DS-3T0506HP-E/HS)',
    categoria: 'Energía y Redes',
    tecnologia: 'Gigabit + Hi-PoE 60W',
    tipo: 'Switch PoE Industrial',
    alimentacion: '48-57V DC',
  },
  'DS-3T0510HP-E/HS': {
    nombre: 'Switch Industrial 8P PoE/Hi-PoE + 2P SFP Gigabit (DS-3T0510HP-E/HS)',
    categoria: 'Energía y Redes',
    tecnologia: 'Gigabit + Hi-PoE',
    tipo: 'Switch PoE Industrial',
    alimentacion: '48-57V DC',
  },
  'DS-3E0524-E(C)': {
    nombre: 'Switch No Gestionable 24 Puertos Gigabit RJ45 (DS-3E0524-E(C))',
    categoria: 'Energía y Redes',
    tecnologia: 'Gigabit Ethernet',
    tipo: 'Switch de Red',
    alimentacion: '100-240V AC',
  },
  'DS-3E1552P-SI': {
    nombre: 'Switch Gestionable L2 48P PoE + 4P SFP Gigabit (DS-3E1552P-SI)',
    categoria: 'Energía y Redes',
    tecnologia: 'Gigabit + PoE 802.3af/at',
    tipo: 'Switch PoE Gestionable',
    alimentacion: '100-240V AC',
  },
  'DS-D5043U3-1V0S': {
    nombre: 'Monitor Profesional 43" 4K UHD HDMI/USB (DS-D5043U3-1V0S)',
    categoria: 'Monitores',
    resolucion: '4K UHD (3840x2160)',
    tecnologia: 'D-LED VA 60Hz',
    tipo: 'Monitor 43"',
    audio: 'Altavoces integrados',
    alimentacion: '100-240V AC',
  },
};

function cleanModelForDisplay(sku) {
  return sku
    .replace(/\(O-STD\)/gi, '')
    .replace(/\(STD\)/gi, '')
    .replace(/\(NEU\)/gi, '')
    .replace(/\(2U\)/gi, '')
    .replace(/\(C\)$/i, '')
    .replace(/\(B\)$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractCommonSpecs(txt) {
  const specs = {};

  // Lente (solo distancias focales reales de cámara, <= 25mm)
  const varifocal = txt.match(/(\d+(?:[.,]\d+)?\s*[-–]\s*\d+(?:[.,]\d+)?\s*mm)/i);
  const fixedLens = txt.match(/\((\d+(?:[.,]\d+)?\s*mm)\)|\blente\s*(?:de\s*)?(\d+(?:[.,]\d+)?\s*mm)|\b(\d+(?:[.,]\d+)?\s*mm)\b/i);
  if (varifocal) {
    const firstNum = parseFloat(varifocal[1].replace(',', '.'));
    if (firstNum > 0 && firstNum <= 25) {
      specs.lente = `${varifocal[1].replace(',', '.').replace(/\s+/g, '')} Motorizado`;
    }
  } else if (fixedLens) {
    const raw = (fixedLens[1] || fixedLens[2] || fixedLens[3]).replace(',', '.').replace(/\s+/g, '');
    const num = parseFloat(raw);
    if (num > 0 && num <= 25) {
      specs.lente = raw;
    }
  }

  // Protección IP / IK
  const ipMatch = txt.match(/\b(IP6[5678])\b/i);
  const ikMatch = txt.match(/\b(IK0[89]|IK10)\b/i);
  if (ipMatch && ikMatch) specs.proteccionIP = `${ipMatch[1].toUpperCase()} / ${ikMatch[1].toUpperCase()}`;
  else if (ipMatch) specs.proteccionIP = ipMatch[1].toUpperCase();
  else if (ikMatch) specs.proteccionIP = ikMatch[1].toUpperCase();

  // Visión nocturna
  const irMatch = txt.match(/\b(?:smart\s*ir|exir(?:\s*2\.0)?|ir(?:\s*led)?)\s*(?:hasta\s*)?(\d+\s*m(?:ts)?)\b/i);
  const wlMatch = txt.match(/\b(?:luz\s*blanca|wl|colorvu|smart\s*dual\s*light|dual\s*light)\s*(?:hasta\s*)?(\d+\s*m(?:ts)?)?\b/i);
  if (/colorvu/i.test(txt)) {
    specs.visionNocturna = irMatch ? `ColorVu / Luz Blanca ${irMatch[1].replace(/mts/i, 'm')}` : 'ColorVu 24/7';
  } else if (irMatch && /dual\s*light|ir\+blanco/i.test(txt)) {
    specs.visionNocturna = `Dual Light (IR + Luz Blanca) ${irMatch[1].replace(/mts/i, 'm')}`;
  } else if (irMatch) {
    specs.visionNocturna = `IR ${irMatch[1].replace(/mts/i, 'm').replace(/\s+/g, '')}`;
  } else if (wlMatch) {
    specs.visionNocturna = wlMatch[1] ? `Luz Blanca ${wlMatch[1].replace(/mts/i, 'm')}` : 'Visión Nocturna';
  }

  // Audio
  if (/doble\s*micr[oó]fono/i.test(txt)) specs.audio = 'Doble micrófono integrado';
  else if (/audio\s*bi-?direccional|two-?way/i.test(txt)) specs.audio = 'Audio bidireccional';
  else if (/micr[oó]fono|audio\s*integrado|\bcon\s*audio\b/i.test(txt)) specs.audio = 'Micrófono integrado';

  // Alimentación
  const hasPoe = /\bpoe\b|802\.3af|802\.3at/i.test(txt);
  const has12v = /\b12\s*v\s*dc\b|\b12vdc\b|\b12\s*v\b/i.test(txt);
  if (hasPoe && has12v) specs.alimentacion = '12V DC / PoE';
  else if (hasPoe) specs.alimentacion = 'PoE (802.3af/at)';
  else if (has12v) specs.alimentacion = '12V DC';
  else if (/\b100\s*[-–]\s*240\s*v/i.test(txt)) specs.alimentacion = '100-240V AC';

  return specs;
}

function decodeProduct(p) {
  const sku = (p.codigoInterno || '').trim();
  const ref = (p.referencia || sku).trim();
  const marca = p.marca?.nombre || '';
  const cat = p.categoria?.nombre || '';
  const fullText = `${sku} ${ref} ${p.modelo || ''} ${p.nombre || ''} ${p.nombreOficial || ''} ${p.descripcion || ''}`;
  const lower = fullText.toLowerCase();

  // 1. Override directo por referencia oficial verificada
  if (OFFICIAL_OVERRIDES[sku]) {
    const ov = OFFICIAL_OVERRIDES[sku];
    return {
      nombre: ov.nombre,
      referencia: ref,
      modelo: p.modelo || ref,
      targetCategory: ov.categoria,
      resolucion: ov.resolucion || p.resolucion,
      tecnologia: ov.tecnologia || p.tecnologia,
      tipo: ov.tipo || p.tipo,
      lente: ov.lente || p.lente,
      audio: ov.audio || p.audio,
      visionNocturna: ov.visionNocturna || p.visionNocturna,
      alimentacion: ov.alimentacion || p.alimentacion,
      proteccionIP: ov.proteccionIP || p.proteccionIP,
    };
  }

  const common = extractCommonSpecs(fullText);
  let resolucion = p.resolucion || null;
  let tecnologia = p.tecnologia || null;
  let tipo = p.tipo || null;
  let audio = p.audio || common.audio || null;
  let alimentacion = p.alimentacion || common.alimentacion || null;
  let proteccionIP = p.proteccionIP || common.proteccionIP || null;
  let visionNocturna = p.visionNocturna || common.visionNocturna || null;
  let lente = p.lente || common.lente || null;
  let targetCategory = null;

  // Resolución desde texto o nomenclatura
  if (!resolucion) {
    if (/\b32\s*mp\b|\b8k\b/i.test(fullText)) resolucion = '32MP (8K)';
    else if (/\b12\s*mp\b/i.test(fullText)) resolucion = '12MP';
    else if (/\b11\s*mp\b/i.test(fullText)) resolucion = '11MP';
    else if (/\b8\s*mp\b|\b4k\b|3840\s*[×x]\s*2160/i.test(fullText)) resolucion = '8MP (4K)';
    else if (/\b6\s*mp\b/i.test(fullText)) resolucion = '6MP';
    else if (/\b5\s*mp\b|\b3k\b|2960\s*[×x]\s*1665|2560\s*[×x]\s*1944/i.test(fullText)) resolucion = '5MP (3K)';
    else if (/\b4\s*mp\b|\b2k\b|2560\s*[×x]\s*1440|2688\s*[×x]\s*1520/i.test(fullText)) resolucion = '4MP';
    else if (/\b3\s*mp\b/i.test(fullText)) resolucion = '3MP';
    else if (/\b2\s*mp\b|1080p|1920\s*[×x]\s*1080/i.test(fullText)) resolucion = '2MP (1080p)';
    else if (/\b1\s*mp\b|720p/i.test(fullText)) resolucion = '1MP (720p)';
  }

  // Decodificación Hikvision / iDS cámaras
  if (/^i?DS-2CE/i.test(sku)) {
    tecnologia = tecnologia || 'HD-TVI / 4 en 1';
    if (!tipo) {
      if (/^DS-2CE1/i.test(sku)) tipo = 'Bala';
      else if (/^DS-2CE5|^DS-2CE7/i.test(sku)) tipo = 'Domo';
    }
    if (!resolucion) {
      if (/D0T|D3T|D8T/i.test(sku)) resolucion = '2MP (1080p)';
      else if (/H0T|H3T|H8T/i.test(sku)) resolucion = '5MP (3K)';
      else if (/L0T|L2T|U0T|U1T/i.test(sku)) resolucion = '8MP (4K)';
    }
    if (/FS|LPFS|LFS|S\(/i.test(sku) && !audio) audio = 'Micrófono integrado';
    alimentacion = alimentacion || '12V DC';
  } else if (/^i?DS-2CD/i.test(sku)) {
    tecnologia = tecnologia || 'IP';
    if (!tipo) {
      if (/^i?DS-2CD[123]0|^i?DS-2CD26|^i?DS-2CD2T|^i?DS-2CD5T/i.test(sku)) tipo = 'Bala';
      else if (/^i?DS-2CD[123][13]|^i?DS-2CD27|^i?DS-2CD21/i.test(sku)) tipo = 'Domo';
    }
    if (!resolucion) {
      const m = sku.match(/DS-2CD\d[A-Z0-9]?([2468])\d/i);
      if (m) {
        const digit = m[1];
        if (digit === '2') resolucion = '2MP (1080p)';
        else if (digit === '4') resolucion = '4MP';
        else if (digit === '6') resolucion = '6MP';
        else if (digit === '8') resolucion = '8MP (4K)';
      }
    }
    if (/U|S|SL/i.test(sku) && !audio) audio = 'Micrófono integrado';
    alimentacion = alimentacion || '12V DC / PoE';
  } else if (/^DS-2DE|^DS-2AE/i.test(sku)) {
    tipo = tipo || 'PTZ';
    tecnologia = tecnologia || (/^DS-2DE/i.test(sku) ? 'IP' : 'HD-TVI');
  } else if (/^DH-HAC/i.test(sku)) {
    tecnologia = tecnologia || 'HDCVI / 4 en 1';
    if (!tipo) {
      if (/HFW|B[12]A/i.test(sku)) tipo = 'Bala';
      else if (/HDW|HDBW|T[12]A/i.test(sku)) tipo = 'Domo';
    }
    if (!resolucion) {
      if (/1200|1209|1230|1239|2241/i.test(sku)) resolucion = '2MP (1080p)';
      else if (/1400|1439|2431|2441/i.test(sku)) resolucion = '4MP';
      else if (/1500|1509|2501/i.test(sku)) resolucion = '5MP';
      else if (/1800|2831/i.test(sku)) resolucion = '8MP (4K)';
    }
    if (/-A\b/i.test(sku) && !audio) audio = 'Micrófono integrado';
    alimentacion = alimentacion || '12V DC';
  } else if (/^DH-IPC|^IPC-/i.test(sku)) {
    tecnologia = tecnologia || (/wifi|wi-fi/i.test(lower) ? 'WiFi / IP' : 'IP');
    if (!tipo) {
      if (/HFW/i.test(sku)) tipo = 'Bala';
      else if (/HDW|HDBW/i.test(sku)) tipo = 'Domo';
      else if (/PT|S\d|H3|A22/i.test(sku)) tipo = 'PT / WiFi';
    }
    alimentacion = alimentacion || (/wifi/i.test(lower) ? '12V DC / 5V USB' : '12V DC / PoE');
  } else if (/^DHI-NVR|^DS-7[67]\d{2}N|^iDS-77\d{2}N/i.test(sku)) {
    tecnologia = tecnologia || 'IP';
    const chMatch = sku.match(/(?:NVR\d{2}|DS-7[67]|iDS-77)(04|08|16|32|64)/i);
    if (chMatch) tipo = tipo || `NVR ${Number(chMatch[1])} Canales`;
    else tipo = tipo || 'NVR';
    targetCategory = 'NVR';
  } else if (/^DH-XVR|^XVR|^DS-7[12]\d{2}H|^iDS-7[12]\d{2}H/i.test(sku)) {
    tecnologia = tecnologia || 'Penta-brid / 5 en 1';
    const chMatch = sku.match(/(?:XVR\d[A-Z0-9]|DS-7[12]|iDS-7[12])(04|08|16|32)/i);
    if (chMatch) tipo = tipo || `XVR ${Number(chMatch[1])} Canales`;
    else tipo = tipo || 'DVR / XVR';
    targetCategory = 'DVR / XVR';
  } else if (/^DH-[HP]\d|^CS-[CH]/i.test(sku) || (/c[aá]mara.*wi-?fi/i.test(lower) && !tecnologia)) {
    tecnologia = tecnologia || 'WiFi / IP';
    tipo = tipo || (/\bpt\b|\b360\b|pan|cruiser|ranger/i.test(lower) ? 'PT / WiFi' : 'WiFi');
    alimentacion = alimentacion || '12V DC / 5V USB';
  } else if (/^DS-3E|^DS-3T|^DH-PFS|^PFS/i.test(sku)) {
    tecnologia = tecnologia || (/poe|p-|hp/i.test(lower) ? 'Ethernet + PoE' : 'Ethernet');
    tipo = tipo || (/poe|p-|hp/i.test(lower) ? 'Switch PoE' : 'Switch');
    targetCategory = 'Energía y Redes';
  } else if (/^DS-D50|^LM\d{2}/i.test(sku)) {
    tipo = tipo || 'Monitor';
    targetCategory = 'Monitores';
  }

  // Construcción de nombre legible si el actual es malo/genérico/truncado
  const currentName = (p.nombre || '').trim();
  const isBadName =
    !currentName ||
    currentName.length < 15 ||
    /^[+≥(0-9.,-]/.test(currentName) ||
    /^(xvr 5 en 1|nvr 1u|nvr 1\.5u|c[aá]mara wifi|camara ip|sfp|lux|mm|8k|type c|motorizado\s*\d*|configurabl|43″ uhd)/i.test(
      currentName,
    ) ||
    /^(24 puertos|2 entradas|ir\+blanco)/i.test(currentName);

  let finalName = currentName;
  if (isBadName) {
    const shortModel = cleanModelForDisplay(sku);
    const parts = [];

    if (/NVR/i.test(tipo || cat)) {
      parts.push(tipo || 'NVR');
      if (resolucion) parts.push(`hasta ${resolucion}`);
    } else if (/XVR|DVR/i.test(tipo || cat)) {
      parts.push(tipo || 'XVR 5 en 1');
      if (resolucion) parts.push(resolucion);
    } else if (/Cámaras/i.test(cat) || /^i?DS-2C|^DH-HAC|^DH-IPC|^IPC-/i.test(sku)) {
      const camPrefix =
        tipo === 'PTZ'
          ? 'Cámara PTZ'
          : tipo === 'Domo'
            ? 'Cámara Domo'
            : tipo === 'Bala'
              ? 'Cámara Bala'
              : 'Cámara';
      parts.push(camPrefix);
      if (tecnologia) parts.push(tecnologia.split('/')[0].trim());
      if (resolucion) parts.push(resolucion);
      if (lente) parts.push(lente.replace(' Motorizado', ''));
      if (/colorvu/i.test(lower)) parts.push('ColorVu');
    } else if (cat === 'Monitores' || targetCategory === 'Monitores') {
      const inch = sku.match(/(?:D50|LM)(\d{2})/i);
      parts.push(`Monitor ${inch ? `${inch[1]}"` : ''}`.trim());
      if (resolucion) parts.push(resolucion);
    } else if (cat === 'Alarmas' || targetCategory === 'Alarmas' || /^DS-P/i.test(sku)) {
      parts.push(tipo || 'Dispositivo de Alarma');
    } else if (targetCategory === 'Energía y Redes' || /^DS-3/i.test(sku)) {
      parts.push(tipo || 'Equipo de Red');
    } else {
      parts.push(tipo || cat || 'Equipo');
    }

    if (marca && marca !== 'Genérico') parts.push(marca);
    finalName = `${parts.join(' ')} (${shortModel})`.replace(/\s+/g, ' ').trim();
  }

  return {
    nombre: finalName,
    referencia: ref,
    modelo: p.modelo || ref,
    targetCategory,
    resolucion,
    tecnologia,
    tipo,
    lente,
    audio,
    visionNocturna,
    alimentacion,
    proteccionIP,
  };
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const prisma = createPrisma();

  try {
    const categories = await prisma.categoria.findMany();
    const catByName = new Map(categories.map((c) => [c.nombre, c.id]));

    const products = await prisma.producto.findMany({
      include: {
        marca: { select: { nombre: true } },
        categoria: { select: { nombre: true } },
      },
    });

    let updatedCount = 0;
    let renamedCount = 0;
    let techFilledCount = 0;
    let catFixedCount = 0;
    const samples = [];

    for (const p of products) {
      const decoded = decodeProduct(p);
      const data = {};

      if (decoded.nombre && decoded.nombre !== p.nombre) {
        data.nombre = decoded.nombre;
        renamedCount++;
      }
      if (!p.referencia && decoded.referencia) data.referencia = decoded.referencia;
      if (!p.modelo && decoded.modelo) data.modelo = decoded.modelo;
      if (decoded.targetCategory && catByName.has(decoded.targetCategory)) {
        const newCatId = catByName.get(decoded.targetCategory);
        if (newCatId !== p.categoriaId) {
          data.categoriaId = newCatId;
          catFixedCount++;
        }
      }

      const techFields = [
        'resolucion',
        'tecnologia',
        'tipo',
        'lente',
        'audio',
        'visionNocturna',
        'alimentacion',
        'proteccionIP',
      ];
      let filledAnyTech = false;
      for (const f of techFields) {
        if (!p[f] && decoded[f]) {
          data[f] = decoded[f];
          filledAnyTech = true;
        }
      }
      if (filledAnyTech) techFilledCount++;

      if (Object.keys(data).length > 0) {
        updatedCount++;
        if (samples.length < 15 && data.nombre) {
          samples.push({
            sku: p.codigoInterno,
            before: p.nombre,
            after: data.nombre,
            tech: {
              res: data.resolucion || p.resolucion,
              tec: data.tecnologia || p.tecnologia,
              tipo: data.tipo || p.tipo,
              lente: data.lente || p.lente,
              ip: data.proteccionIP || p.proteccionIP,
            },
          });
        }
        if (!dryRun) {
          await prisma.producto.update({
            where: { id: p.id },
            data,
          });
        }
      }
    }

    console.log(
      JSON.stringify(
        {
          dryRun,
          totalProducts: products.length,
          updatedCount,
          renamedCount,
          techFilledCount,
          catFixedCount,
          samples,
        },
        null,
        2,
      ),
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
