"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiQuotationAgentService = void 0;
const common_1 = require("@nestjs/common");
const catalog_selector_service_1 = require("./catalog-selector.service");
const cctv_solution_designer_service_1 = require("./cctv-solution-designer.service");
const quote_validator_service_1 = require("./quote-validator.service");
const requirement_parser_service_1 = require("./requirement-parser.service");
const TIER_LABELS = {
    ECONOMICA: 'Opción Económica',
    RECOMENDADA: 'Opción Recomendada',
    PREMIUM: 'Opción Premium / Mejor Calidad',
};
let AiQuotationAgentService = class AiQuotationAgentService {
    parser;
    designer;
    selector;
    validator;
    constructor(parser, designer, selector, validator) {
        this.parser = parser;
        this.designer = designer;
        this.selector = selector;
        this.validator = validator;
    }
    async generateQuoteDraft(prompt, preferredBrand) {
        const [{ requirements, engine }, { catalog, history, popularityMap }] = await Promise.all([
            this.parser.parse(prompt, preferredBrand),
            this.selector.loadCatalogAndHistory(),
        ]);
        const tiersToBuild = requirements.requestedTiers.length > 0
            ? requirements.requestedTiers
            : [requirements.qualityTier];
        const options = tiersToBuild.map((tier) => this.buildOption(tier, requirements, catalog, popularityMap, engine));
        const primary = options.find((o) => o.tier === 'RECOMENDADA' && o.isValid) ||
            options.find((o) => o.isValid) ||
            options[0];
        const design = this.designer.design(requirements, primary.tier);
        return {
            engine,
            summary: primary.summary,
            requirements,
            items: primary.items,
            warnings: [...primary.errors, ...primary.warnings],
            estimatedTotal: primary.estimatedTotal,
            options,
            design,
            validation: {
                isValid: primary.isValid,
                errors: primary.errors,
                warnings: primary.warnings,
            },
            assumptions: requirements.assumptions,
            clarifications: requirements.clarifications,
            historicalInsights: history,
        };
    }
    buildOption(tier, req, catalog, popularityMap, engine) {
        const design = this.designer.design(req, tier);
        const items = [];
        const preWarnings = [];
        let recorder = null;
        if (design.requiresRecorder) {
            const recRes = this.selector.selectRecorder(catalog, req, tier, popularityMap);
            recorder = recRes.product;
            if (recorder) {
                items.push({
                    productoId: recorder.id,
                    tipo: 'PRODUCTO',
                    nombre: recorder.nombre,
                    descripcion: recorder.descripcion ||
                        `${recorder.marca?.nombre || ''} ${recorder.codigoInterno}`.trim(),
                    cantidad: 1,
                    precioUnit: Number(recorder.precioVenta),
                    role: 'Grabador',
                    justification: design.components.find((c) => c.role === 'Grabador')
                        ?.justification,
                });
                if (recRes.warning)
                    preWarnings.push(recRes.warning);
            }
        }
        if (req.environment === 'MIXED' &&
            req.indoorCount > 0 &&
            req.outdoorCount > 0) {
            const indoorCam = this.selector.selectCamera(catalog, req, tier, popularityMap, 'DOMO');
            const exclude = indoorCam ? new Set([indoorCam.id]) : undefined;
            const outdoorCam = this.selector.selectCamera(catalog, req, tier, popularityMap, 'BALA', exclude);
            if (indoorCam && outdoorCam) {
                items.push({
                    productoId: indoorCam.id,
                    tipo: 'PRODUCTO',
                    nombre: indoorCam.nombre,
                    descripcion: indoorCam.descripcion ||
                        `${indoorCam.marca?.nombre || ''} ${indoorCam.codigoInterno}`.trim(),
                    cantidad: req.indoorCount,
                    precioUnit: Number(indoorCam.precioVenta),
                    role: 'Cámaras Interiores',
                    justification: `${req.indoorCount} cámaras Domo para interior.`,
                });
                items.push({
                    productoId: outdoorCam.id,
                    tipo: 'PRODUCTO',
                    nombre: outdoorCam.nombre,
                    descripcion: outdoorCam.descripcion ||
                        `${outdoorCam.marca?.nombre || ''} ${outdoorCam.codigoInterno}`.trim(),
                    cantidad: req.outdoorCount,
                    precioUnit: Number(outdoorCam.precioVenta),
                    role: 'Cámaras Exteriores',
                    justification: `${req.outdoorCount} cámaras Bala para exterior.`,
                });
            }
            else {
                const singleCam = indoorCam || outdoorCam;
                if (singleCam) {
                    items.push({
                        productoId: singleCam.id,
                        tipo: 'PRODUCTO',
                        nombre: singleCam.nombre,
                        descripcion: singleCam.descripcion ||
                            `${singleCam.marca?.nombre || ''} ${singleCam.codigoInterno}`.trim(),
                        cantidad: req.cameraCount,
                        precioUnit: Number(singleCam.precioVenta),
                        role: 'Cámaras',
                        justification: `${req.cameraCount} cámaras compatibles para interior/exterior.`,
                    });
                }
            }
        }
        else {
            const cam = this.selector.selectCamera(catalog, req, tier, popularityMap);
            if (cam) {
                items.push({
                    productoId: cam.id,
                    tipo: 'PRODUCTO',
                    nombre: cam.nombre,
                    descripcion: cam.descripcion ||
                        `${cam.marca?.nombre || ''} ${cam.codigoInterno}`.trim(),
                    cantidad: req.cameraCount,
                    precioUnit: Number(cam.precioVenta),
                    role: 'Cámaras',
                    justification: design.components.find((c) => c.role === 'Cámaras')
                        ?.justification,
                });
            }
        }
        const storageRes = this.selector.selectStorage(catalog, design.storageCalculation.recommendedDiskTb, req.technology === 'WIFI');
        if (storageRes.product) {
            const hdd = storageRes.product;
            items.push({
                productoId: hdd.id,
                tipo: 'PRODUCTO',
                nombre: hdd.nombre,
                descripcion: hdd.descripcion ||
                    `Almacenamiento estimado ${design.storageCalculation.recommendedDiskTb}TB (${req.storageDays} días)`,
                cantidad: req.technology === 'WIFI' ? req.cameraCount : 1,
                precioUnit: Number(hdd.precioVenta),
                role: 'Almacenamiento',
                justification: design.components.find((c) => c.role === 'Almacenamiento')
                    ?.justification,
            });
            if (storageRes.warning)
                preWarnings.push(storageRes.warning);
        }
        else {
            preWarnings.push(storageRes.warning ||
                'No se encontró unidad de almacenamiento activa en el catálogo.');
        }
        const accessories = this.selector.selectAccessories(catalog, req, design, recorder);
        items.push(...accessories.items);
        preWarnings.push(...accessories.warnings);
        if (req.includeInstallation && !req.onlyEquipment) {
            const cams = req.cameraCount;
            const unitInstallPrice = req.cabinetType === 'PTZ'
                ? 75000
                : req.technology === 'IP'
                    ? 55000
                    : req.technology === 'WIFI'
                        ? 35000
                        : 45000;
            items.push({
                tipo: 'SERVICIO',
                nombre: `Instalación y puesta en marcha (${cams} ${cams === 1 ? 'cámara' : 'cámaras'})`,
                descripcion: `Montaje físico de cámaras, conexiones, configuración de ${req.technology === 'WIFI' ? 'red Wi-Fi' : 'grabador y grabación'}, y acceso remoto en app móvil.`,
                cantidad: cams,
                precioUnit: unitInstallPrice,
                role: 'Servicio de Instalación',
                justification: design.components.find((c) => c.role === 'Servicio de Instalación')?.justification,
            });
        }
        const validation = this.validator.validate(items, catalog, req, design);
        const allWarnings = [...new Set([...preWarnings, ...validation.warnings])];
        const estimatedTotal = items.reduce((sum, it) => sum + it.cantidad * it.precioUnit, 0);
        const summary = `${TIER_LABELS[tier]} (${engine === 'gemini' ? 'IA Gemini + Catálogo' : 'Motor CCTV + Catálogo'}) para ${req.cameraCount} cámaras ${req.technology} (${design.storageCalculation.resolution}), retención ${req.storageDays} días (${design.storageCalculation.recommendedDiskTb}TB)${req.brand ? `, marca ${req.brand}` : ''}: ${items.length} líneas.`;
        return {
            tier,
            label: TIER_LABELS[tier],
            summary,
            items,
            estimatedTotal,
            warnings: allWarnings,
            errors: validation.errors,
            isValid: validation.isValid,
        };
    }
};
exports.AiQuotationAgentService = AiQuotationAgentService;
exports.AiQuotationAgentService = AiQuotationAgentService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [requirement_parser_service_1.RequirementParserService,
        cctv_solution_designer_service_1.CctvSolutionDesignerService,
        catalog_selector_service_1.CatalogSelectorService,
        quote_validator_service_1.QuoteValidatorService])
], AiQuotationAgentService);
//# sourceMappingURL=ai-quotation-agent.service.js.map