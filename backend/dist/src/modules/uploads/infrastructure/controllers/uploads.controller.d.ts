import type { Response } from 'express';
interface UploadedMulterFile {
    originalname: string;
    mimetype: string;
    size: number;
    buffer: Buffer;
}
export declare class UploadsController {
    uploadFile(file: UploadedMulterFile | undefined, folder?: string): Promise<{
        filename: string;
        folder: string;
        mimeType: string;
        size: number;
        path: string;
    }>;
    serveFile(folder: string, filename: string, res: Response): void;
}
export {};
