import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../../prisma/prisma.service';
import { CatalogProduct } from '../../domain/cctv-agent.types';
import { AiQuotationAgentService } from './ai-quotation-agent.service';
import { CatalogSelectorService } from './catalog-selector.service';
import { CctvSolutionDesignerService } from './cctv-solution-designer.service';
import { QuoteValidatorService } from './quote-validator.service';
import { RequirementParserService } from './requirement-parser.service';

const makeProduct = (
  overrides: Partial<CatalogProduct> & {
    id: string;
    codigoInterno: string;
    nombre: string;
    precioVenta: number;
  },
): CatalogProduct => ({
  referencia: overrides.codigoInterno,
  modelo: overrides.codigoInterno,
  descripcion: null,
  stock: 10,
  resolucion: null,
  tecnologia: null,
  tipo: null,
  lente: null,
  audio: null,
  visionNocturna: null,
  alimentacion: null,
  proteccionIP: null,
  marca: { nombre: 'Dahua' },
  categoria: { nombre: 'Cámaras' },
  ...overrides,
});

const BASE_CATALOG: CatalogProduct[] = [
  makeProduct({
    id: 'xvr-4ch',
    codigoInterno: 'DH-XVR1B04-I',
    nombre: 'XVR 4 Canales 2MP Dahua',
    precioVenta: 280000,
    resolucion: '2MP',
    tecnologia: 'Penta-brid',
    tipo: 'XVR 4 Canales',
    categoria: { nombre: 'DVR / XVR' },
  }),
  makeProduct({
    id: 'xvr-8ch',
    codigoInterno: 'DH-XVR1B08H-I',
    nombre: 'XVR 8 Canales 5MP Dahua',
    precioVenta: 420000,
    resolucion: '5MP',
    tecnologia: 'Penta-brid',
    tipo: 'XVR 8 Canales',
    categoria: { nombre: 'DVR / XVR' },
  }),
  makeProduct({
    id: 'xvr-16ch',
    codigoInterno: 'DH-XVR5116H-4KL-I3',
    nombre: 'XVR 16 Canales 4K Dahua',
    precioVenta: 890000,
    resolucion: '8MP',
    tecnologia: 'Penta-brid',
    tipo: 'XVR 16 Canales',
    categoria: { nombre: 'DVR / XVR' },
  }),
  makeProduct({
    id: 'nvr-8ch-nopoe',
    codigoInterno: 'DHI-NVR4108HS-4KS3',
    nombre: 'NVR 8 Canales 8MP Dahua',
    precioVenta: 520000,
    resolucion: '8MP',
    tecnologia: 'IP',
    tipo: 'NVR 8 Canales',
    categoria: { nombre: 'NVR' },
  }),
  makeProduct({
    id: 'nvr-8ch-poe',
    codigoInterno: 'DHI-NVR4108HS-8P-4KS3',
    nombre: 'NVR 8 Canales PoE Integrado 8MP Dahua',
    precioVenta: 790000,
    resolucion: '8MP',
    tecnologia: 'IP',
    tipo: 'NVR 8 Canales',
    categoria: { nombre: 'NVR' },
  }),
  makeProduct({
    id: 'cam-ana-2mp-domo',
    codigoInterno: 'DH-HAC-T1A21N',
    nombre: 'Cámara Domo HDCVI 2MP Interior Dahua',
    precioVenta: 75000,
    resolucion: '2MP',
    tecnologia: 'HDCVI',
    tipo: 'Domo',
  }),
  makeProduct({
    id: 'cam-ana-2mp-bala',
    codigoInterno: 'DH-HAC-B1A21N',
    nombre: 'Cámara Bala HDCVI 2MP Exterior IP67 Dahua',
    precioVenta: 82000,
    resolucion: '2MP',
    tecnologia: 'HDCVI',
    tipo: 'Bala',
    proteccionIP: 'IP67',
  }),
  makeProduct({
    id: 'cam-ana-5mp-bala',
    codigoInterno: 'DH-HAC-HFW1500T-A',
    nombre: 'Cámara Bala HDCVI 5MP ColorVu Audio Exterior IP67 Dahua',
    precioVenta: 145000,
    resolucion: '5MP',
    tecnologia: 'HDCVI',
    tipo: 'Bala',
    proteccionIP: 'IP67',
    audio: 'Micrófono integrado',
  }),
  makeProduct({
    id: 'cam-ip-4mp',
    codigoInterno: 'DH-IPC-HDW1431S',
    nombre: 'Cámara Domo IP 4MP PoE Dahua',
    precioVenta: 210000,
    resolucion: '4MP',
    tecnologia: 'IP',
    tipo: 'Domo',
  }),
  makeProduct({
    id: 'cam-wifi-3mp',
    codigoInterno: 'IPC-S2EN-3R1S-IMOU',
    nombre: 'Cámara WiFi 3MP IMOU',
    precioVenta: 165000,
    resolucion: '3MP',
    tecnologia: 'WiFi / IP',
    tipo: 'PT / WiFi',
    marca: { nombre: 'IMOU' },
    categoria: { nombre: 'Cámaras WiFi' },
  }),
  makeProduct({
    id: 'hdd-1tb',
    codigoInterno: 'HDD-1TB',
    nombre: 'Disco Duro 1TB WD Purple Surveillance',
    precioVenta: 230000,
    categoria: { nombre: 'Almacenamiento' },
  }),
  makeProduct({
    id: 'hdd-4tb',
    codigoInterno: 'HDD-4TB',
    nombre: 'Disco Duro 4TB WD Purple Surveillance',
    precioVenta: 520000,
    categoria: { nombre: 'Almacenamiento' },
  }),
  makeProduct({
    id: 'microsd-64',
    codigoInterno: 'MICROSD-64GB',
    nombre: 'Memoria MicroSD 64GB Surveillance',
    precioVenta: 45000,
    categoria: { nombre: 'Almacenamiento' },
  }),
  makeProduct({
    id: 'poe-8p',
    codigoInterno: 'DS-3E0109P-E',
    nombre: 'Switch PoE 8 Puertos Hikvision',
    precioVenta: 380000,
    marca: { nombre: 'Hikvision' },
    categoria: { nombre: 'Energía y Redes' },
  }),
  makeProduct({
    id: 'balun-1',
    codigoInterno: 'DH-PFM800-4MP',
    nombre: 'Video Balun Pasivo HD 4MP',
    precioVenta: 15000,
    categoria: { nombre: 'Accesorios' },
  }),
  makeProduct({
    id: 'psu-12v',
    codigoInterno: 'PSU-12V-2A',
    nombre: 'Fuente de Alimentación Regulada 12V 2A',
    precioVenta: 18000,
    categoria: { nombre: 'Energía y Redes' },
  }),
  makeProduct({
    id: 'caja-1',
    codigoInterno: 'CAJA-PASO-10',
    nombre: 'Caja de Paso Estanca 10x10',
    precioVenta: 9000,
    categoria: { nombre: 'Accesorios' },
  }),
  makeProduct({
    id: 'utp-1',
    codigoInterno: 'UTP-CAT5E-305',
    nombre: 'Bobina Cable UTP Cat5e 305m',
    precioVenta: 320000,
    categoria: { nombre: 'Cableado' },
  }),
];

function createService(catalog: CatalogProduct[]) {
  const prismaMock = {
    producto: {
      findMany: jest.fn().mockResolvedValue(catalog),
    },
    cotizacionDetalle: {
      findMany: jest.fn().mockResolvedValue([]),
    },
    cotizacion: {
      count: jest.fn().mockResolvedValue(0),
    },
  } as unknown as PrismaService;

  const configMock = {
    get: jest.fn().mockReturnValue(undefined),
  } as unknown as ConfigService;

  const parser = new RequirementParserService(configMock);
  const designer = new CctvSolutionDesignerService();
  const selector = new CatalogSelectorService(prismaMock);
  const validator = new QuoteValidatorService(selector);

  return new AiQuotationAgentService(parser, designer, selector, validator);
}

describe('AiQuotationAgentService', () => {
  it('1. Cotización de 4 cámaras analógicas completa y válida', async () => {
    const service = createService(BASE_CATALOG);
    const res = await service.generateQuoteDraft(
      'Necesito 4 cámaras analógicas con DVR de 4 canales e instalación',
    );

    expect(res.validation.isValid).toBe(true);
    expect(res.items.some((i) => i.role === 'Grabador')).toBe(true);
    expect(res.items.find((i) => i.role === 'Cámaras')?.cantidad).toBe(4);
    expect(res.items.some((i) => i.role === 'Video Balun')).toBe(true);
    expect(res.items.some((i) => i.role === 'Alimentación')).toBe(true);
    expect(res.items.some((i) => i.role === 'Servicio de Instalación')).toBe(
      true,
    );
  });

  it('2. Cotización de 8 cámaras IP PoE (sin PoE integrado en NVR agrega Switch PoE)', async () => {
    const noPoeCatalog = BASE_CATALOG.filter((p) => p.id !== 'nvr-8ch-poe');
    const service = createService(noPoeCatalog);
    const res = await service.generateQuoteDraft(
      'Cotización de 8 cámaras IP PoE con NVR de 8 canales',
    );

    expect(res.validation.isValid).toBe(true);
    expect(res.items.some((i) => i.role === 'Switch PoE')).toBe(true);
    expect(res.items.some((i) => i.role === 'Video Balun')).toBe(false);
  });

  it('3. Cotización con cámaras Wi-Fi usa MicroSD y omite DVR/baluns/UTP', async () => {
    const service = createService(BASE_CATALOG);
    const res = await service.generateQuoteDraft(
      'Quiero 3 cámaras WiFi para mi casa',
    );

    expect(res.validation.isValid).toBe(true);
    expect(res.items.some((i) => i.role === 'Grabador')).toBe(false);
    expect(res.items.some((i) => i.role === 'Video Balun')).toBe(false);
    expect(res.items.some((i) => i.role === 'Cableado UTP')).toBe(false);
    expect(res.items.find((i) => i.role === 'Almacenamiento')?.productoId).toBe(
      'microsd-64',
    );
  });

  it('4. Instalación con cámaras interiores y exteriores separa Domo y Bala', async () => {
    const service = createService(BASE_CATALOG);
    const res = await service.generateQuoteDraft(
      'Necesito 2 cámaras de interior y 2 cámaras de exterior Dahua',
    );

    expect(res.validation.isValid).toBe(true);
    const indoor = res.items.find((i) => i.role === 'Cámaras Interiores');
    const outdoor = res.items.find((i) => i.role === 'Cámaras Exteriores');
    expect(indoor?.cantidad).toBe(2);
    expect(outdoor?.cantidad).toBe(2);
    expect(indoor?.productoId).not.toBe(outdoor?.productoId);
  });

  it('5. Solicitud de solo equipos excluye accesorios e instalación', async () => {
    const service = createService(BASE_CATALOG);
    const res = await service.generateQuoteDraft(
      'Cotiza 4 cámaras Dahua solo equipos',
    );

    expect(res.validation.isValid).toBe(true);
    expect(res.items.some((i) => i.tipo === 'SERVICIO')).toBe(false);
    expect(res.items.some((i) => i.role === 'Video Balun')).toBe(false);
    expect(res.items.some((i) => i.role === 'Cableado UTP')).toBe(false);
  });

  it('6. Solicitud sin accesorios mantiene instalación pero omite materiales', async () => {
    const service = createService(BASE_CATALOG);
    const res = await service.generateQuoteDraft(
      'Cotiza 4 cámaras Dahua sin accesorios',
    );

    expect(res.validation.isValid).toBe(true);
    expect(res.items.some((i) => i.role === 'Video Balun')).toBe(false);
    expect(res.items.some((i) => i.role === 'Servicio de Instalación')).toBe(
      true,
    );
  });

  it('7. Grabador de 8 canales no disponible selecciona alternativa compatible de 16 canales', async () => {
    const catalogSin8ch = BASE_CATALOG.filter((p) => p.id !== 'xvr-8ch');
    const service = createService(catalogSin8ch);
    const res = await service.generateQuoteDraft(
      'Necesito 8 cámaras Dahua con DVR',
    );

    expect(res.validation.isValid).toBe(true);
    expect(res.items.find((i) => i.role === 'Grabador')?.productoId).toBe(
      'xvr-16ch',
    );
    expect(res.warnings.some((w) => w.includes('16 canales'))).toBe(true);
  });

  it('8. Disco duro insuficiente para los días solicitados genera advertencia explícita', async () => {
    const only1TbCatalog = BASE_CATALOG.filter((p) => p.id !== 'hdd-4tb');
    const service = createService(only1TbCatalog);
    const res = await service.generateQuoteDraft(
      '8 cámaras de 5MP con grabación de 30 días',
    );

    expect(res.warnings.some((w) => w.includes('Capacidad insuficiente'))).toBe(
      true,
    );
  });

  it('9. Productos sin stock generan advertencia comercial', async () => {
    const lowStockCatalog = BASE_CATALOG.map((p) =>
      p.id === 'cam-ana-2mp-domo' || p.id === 'cam-ana-2mp-bala'
        ? { ...p, stock: 1 }
        : p,
    );
    const service = createService(lowStockCatalog);
    const res = await service.generateQuoteDraft('4 cámaras Dahua 2MP');

    expect(res.warnings.some((w) => w.includes('Stock insuficiente'))).toBe(
      true,
    );
  });

  it('10. Ausencia de productos compatibles reporta error crítico en validación', async () => {
    const noCamerasCatalog = BASE_CATALOG.filter(
      (p) => !p.categoria?.nombre.includes('Cámaras'),
    );
    const service = createService(noCamerasCatalog);
    const res = await service.generateQuoteDraft('4 cámaras Dahua');

    expect(res.validation.isValid).toBe(false);
    expect(
      res.validation.errors.some((e) => e.includes('No se encontraron cámaras')),
    ).toBe(true);
  });

  it('11. Evita switch PoE redundante cuando el NVR ya incluye PoE integrado', async () => {
    const service = createService(BASE_CATALOG);
    const res = await service.generateQuoteDraft(
      '8 cámaras IP PoE Dahua con NVR',
    );

    expect(res.validation.isValid).toBe(true);
    const recorder = res.items.find((i) => i.role === 'Grabador');
    expect(recorder?.productoId).toBe('nvr-8ch-poe');
    expect(res.items.some((i) => i.role === 'Switch PoE')).toBe(false);
  });

  it('12. Genera alternativas económica y premium realmente diferenciadas', async () => {
    const service = createService(BASE_CATALOG);
    const res = await service.generateQuoteDraft(
      'Necesito instalar 8 cámaras Dahua en un establecimiento comercial, con buena calidad de imagen, grabación de 30 días y visualización desde el celular. Dame una opción económica y otra de mejor calidad',
    );

    expect(res.options).toHaveLength(2);
    const econ = res.options.find((o) => o.tier === 'ECONOMICA')!;
    const prem = res.options.find((o) => o.tier === 'PREMIUM')!;
    expect(econ.isValid).toBe(true);
    expect(prem.isValid).toBe(true);
    expect(prem.estimatedTotal).toBeGreaterThan(econ.estimatedTotal);
  });

  it('13. Datos incompletos en el requerimiento documentan supuestos y aclaraciones', async () => {
    const service = createService(BASE_CATALOG);
    const res = await service.generateQuoteDraft('Quiero cámaras para mi negocio');

    expect(res.validation.isValid).toBe(true);
    expect(res.assumptions.length).toBeGreaterThan(0);
    expect(res.clarifications.length).toBeGreaterThan(0);
  });
});
