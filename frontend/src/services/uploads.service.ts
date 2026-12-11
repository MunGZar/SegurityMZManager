import { getApiBaseUrl, uploadFormData } from '@/lib/api';

export type UploadFolder = 'evidencias' | 'productos' | 'empresa';

export interface UploadResult {
  filename: string;
  folder: string;
  mimeType: string;
  size: number;
  path: string;
  url: string;
}

export const uploadsService = {
  upload: async (file: File, folder: UploadFolder): Promise<UploadResult> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await uploadFormData<Omit<UploadResult, 'url'>>(
      `/uploads?folder=${encodeURIComponent(folder)}`,
      formData
    );
    return {
      ...res,
      url: `${getApiBaseUrl()}${res.path}`,
    };
  },
};
