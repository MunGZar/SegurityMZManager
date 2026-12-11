"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UploadsController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const swagger_1 = require("@nestjs/swagger");
const crypto_1 = require("crypto");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const jwt_auth_guard_1 = require("../../../auth/infrastructure/guards/jwt-auth.guard");
const ALLOWED_FOLDERS = new Set(['evidencias', 'productos', 'empresa']);
const ALLOWED_MIMES = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf',
]);
const MAX_FILE_SIZE_BYTES = 8 * 1024 * 1024;
function sanitizeFolder(folder) {
    if (folder && ALLOWED_FOLDERS.has(folder)) {
        return folder;
    }
    return 'evidencias';
}
function getSafeExtension(originalName, mimeType) {
    const ext = path.extname(originalName).toLowerCase();
    if (['.jpg', '.jpeg', '.png', '.webp', '.pdf'].includes(ext)) {
        return ext;
    }
    if (mimeType === 'image/jpeg')
        return '.jpg';
    if (mimeType === 'image/png')
        return '.png';
    if (mimeType === 'image/webp')
        return '.webp';
    if (mimeType === 'application/pdf')
        return '.pdf';
    return '';
}
function hasValidMagicBytes(buffer, mimeType) {
    if (buffer.length < 4)
        return false;
    if (mimeType === 'image/jpeg') {
        return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    }
    if (mimeType === 'image/png') {
        return (buffer[0] === 0x89 &&
            buffer[1] === 0x50 &&
            buffer[2] === 0x4e &&
            buffer[3] === 0x47);
    }
    if (mimeType === 'image/webp') {
        return (buffer.length >= 12 &&
            buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
            buffer.subarray(8, 12).toString('ascii') === 'WEBP');
    }
    if (mimeType === 'application/pdf') {
        return buffer.subarray(0, 4).toString('ascii') === '%PDF';
    }
    return false;
}
let UploadsController = class UploadsController {
    async uploadFile(file, folder) {
        if (!file) {
            throw new common_1.BadRequestException('No se recibió ningún archivo');
        }
        if (!ALLOWED_MIMES.has(file.mimetype)) {
            throw new common_1.BadRequestException('Formato no permitido. Usa JPG, PNG, WEBP o PDF.');
        }
        if (!hasValidMagicBytes(file.buffer, file.mimetype)) {
            throw new common_1.BadRequestException('El contenido del archivo no coincide con el formato declarado.');
        }
        const safeFolder = sanitizeFolder(folder);
        const ext = getSafeExtension(file.originalname, file.mimetype);
        const filename = `${Date.now()}-${(0, crypto_1.randomUUID)()}${ext}`;
        const dir = path.join(process.cwd(), 'uploads', safeFolder);
        await fs.promises.mkdir(dir, { recursive: true });
        await fs.promises.writeFile(path.join(dir, filename), file.buffer);
        return {
            filename,
            folder: safeFolder,
            mimeType: file.mimetype,
            size: file.size,
            path: `/uploads/${safeFolder}/${filename}`,
        };
    }
    serveFile(folder, filename, res) {
        if (!ALLOWED_FOLDERS.has(folder)) {
            throw new common_1.NotFoundException('Carpeta no válida');
        }
        const safeName = path.basename(filename);
        const fullPath = path.join(process.cwd(), 'uploads', folder, safeName);
        if (!fs.existsSync(fullPath)) {
            throw new common_1.NotFoundException('Archivo no encontrado');
        }
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        return res.sendFile(fullPath);
    }
};
exports.UploadsController = UploadsController;
__decorate([
    (0, common_1.Post)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({
        summary: 'Subir imagen o PDF (evidencias, productos, empresa)',
    }),
    (0, swagger_1.ApiConsumes)('multipart/form-data'),
    (0, swagger_1.ApiBody)({
        schema: {
            type: 'object',
            properties: {
                file: { type: 'string', format: 'binary' },
            },
        },
    }),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file', {
        limits: { fileSize: MAX_FILE_SIZE_BYTES },
    })),
    __param(0, (0, common_1.UploadedFile)()),
    __param(1, (0, common_1.Query)('folder')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], UploadsController.prototype, "uploadFile", null);
__decorate([
    (0, common_1.Get)(':folder/:filename'),
    (0, swagger_1.ApiOperation)({ summary: 'Obtener archivo subido' }),
    __param(0, (0, common_1.Param)('folder')),
    __param(1, (0, common_1.Param)('filename')),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", void 0)
], UploadsController.prototype, "serveFile", null);
exports.UploadsController = UploadsController = __decorate([
    (0, swagger_1.ApiTags)('Uploads'),
    (0, common_1.Controller)('uploads')
], UploadsController);
//# sourceMappingURL=uploads.controller.js.map