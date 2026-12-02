import {
  BadRequestException,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { randomUUID } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import type { Response } from 'express';
import { JwtAuthGuard } from '../../../auth/infrastructure/guards/jwt-auth.guard';

const ALLOWED_FOLDERS = new Set(['evidencias', 'productos', 'empresa']);
const ALLOWED_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);
const MAX_FILE_SIZE_BYTES = 8 * 1024 * 1024; // 8 MB

function sanitizeFolder(folder?: string): string {
  if (folder && ALLOWED_FOLDERS.has(folder)) {
    return folder;
  }
  return 'evidencias';
}

function getSafeExtension(originalName: string, mimeType: string): string {
  const ext = path.extname(originalName).toLowerCase();
  if (['.jpg', '.jpeg', '.png', '.webp', '.pdf'].includes(ext)) {
    return ext;
  }
  if (mimeType === 'image/jpeg') return '.jpg';
  if (mimeType === 'image/png') return '.png';
  if (mimeType === 'image/webp') return '.webp';
  if (mimeType === 'application/pdf') return '.pdf';
  return '';
}

interface UploadedMulterFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

@ApiTags('Uploads')
@Controller('uploads')
export class UploadsController {
  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Subir imagen o PDF (evidencias, productos, empresa)',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_FILE_SIZE_BYTES },
    }),
  )
  async uploadFile(
    @UploadedFile() file: UploadedMulterFile | undefined,
    @Query('folder') folder?: string,
  ) {
    if (!file) {
      throw new BadRequestException('No se recibió ningún archivo');
    }
    if (!ALLOWED_MIMES.has(file.mimetype)) {
      throw new BadRequestException(
        'Formato no permitido. Usa JPG, PNG, WEBP o PDF.',
      );
    }

    const safeFolder = sanitizeFolder(folder);
    const ext = getSafeExtension(file.originalname, file.mimetype);
    const filename = `${Date.now()}-${randomUUID()}${ext}`;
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

  @Get(':folder/:filename')
  @ApiOperation({ summary: 'Obtener archivo subido' })
  serveFile(
    @Param('folder') folder: string,
    @Param('filename') filename: string,
    @Res() res: Response,
  ) {
    if (!ALLOWED_FOLDERS.has(folder)) {
      throw new NotFoundException('Carpeta no válida');
    }
    const safeName = path.basename(filename);
    const fullPath = path.join(process.cwd(), 'uploads', folder, safeName);
    if (!fs.existsSync(fullPath)) {
      throw new NotFoundException('Archivo no encontrado');
    }
    return res.sendFile(fullPath);
  }
}
