-- AlterTable
ALTER TABLE `Cotizacion` ADD COLUMN `formaPago` VARCHAR(191) NULL,
    ADD COLUMN `garantiaTexto` VARCHAR(191) NULL,
    ADD COLUMN `impuesto` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    ADD COLUMN `ivaModo` ENUM('EXENTO', 'INCLUIDO', 'DISCRIMINADO') NOT NULL DEFAULT 'INCLUIDO',
    ADD COLUMN `porcentajeIva` DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
    ADD COLUMN `tiempoEjecucion` VARCHAR(191) NULL,
    ADD COLUMN `tipoDocumento` ENUM('COTIZACION', 'PROFORMA', 'CUENTA_COBRO') NOT NULL DEFAULT 'COTIZACION',
    ADD COLUMN `validezDias` INTEGER NOT NULL DEFAULT 15;

-- CreateTable
CREATE TABLE `EmpresaConfig` (
    `id` VARCHAR(191) NOT NULL DEFAULT 'default',
    `nombreComercial` VARCHAR(191) NOT NULL DEFAULT 'SegurityMZ',
    `razonSocial` VARCHAR(191) NULL,
    `identificacionFiscal` VARCHAR(191) NULL,
    `slogan` VARCHAR(191) NULL DEFAULT 'Seguridad Electrónica, CCTV e Instalaciones Profesionales',
    `telefono` VARCHAR(191) NULL DEFAULT '+57 323 231 0187',
    `whatsapp` VARCHAR(191) NULL DEFAULT '+57 323 231 0187',
    `email` VARCHAR(191) NULL DEFAULT 'giraldojose814@gmail.com',
    `direccion` VARCHAR(191) NULL,
    `ciudad` VARCHAR(191) NULL,
    `logoUrl` TEXT NULL,
    `moneda` VARCHAR(191) NOT NULL DEFAULT 'COP',
    `locale` VARCHAR(191) NOT NULL DEFAULT 'es-CO',
    `banco` VARCHAR(191) NULL,
    `tipoCuenta` VARCHAR(191) NULL,
    `numeroCuenta` VARCHAR(191) NULL,
    `titularCuenta` VARCHAR(191) NULL,
    `documentoTitular` VARCHAR(191) NULL,
    `porcentajeIvaDefault` DECIMAL(5, 2) NOT NULL DEFAULT 19.00,
    `ivaModoDefault` ENUM('EXENTO', 'INCLUIDO', 'DISCRIMINADO') NOT NULL DEFAULT 'INCLUIDO',
    `validezDiasDefault` INTEGER NOT NULL DEFAULT 15,
    `formaPagoDefault` VARCHAR(191) NULL DEFAULT '50% al aprobar la cotización / 50% al entregar.',
    `tiempoEjecucionDefault` VARCHAR(191) NULL DEFAULT '2 a 3 días hábiles tras aprobación.',
    `garantiaDefault` VARCHAR(191) NULL DEFAULT '12 meses de garantía directa por defectos de fábrica e instalación.',
    `nombreAsesorDefault` VARCHAR(191) NULL DEFAULT 'ING. JHARDIHER JOSE GIRALDO MUÑOZ',
    `cargoAsesorDefault` VARCHAR(191) NULL DEFAULT 'Representante Técnico & Comercial',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
