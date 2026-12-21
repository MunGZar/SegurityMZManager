import { fetchApi } from '@/lib/api';

export type UsuarioRol = 'ADMIN' | 'OPERADOR';

export interface UsuarioItem {
  id: string;
  nombre: string;
  email: string;
  rol: UsuarioRol;
  activo: boolean;
  lastActivityAt: string;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateUsuarioInput {
  nombre: string;
  email: string;
  password: string;
  rol: UsuarioRol;
  activo?: boolean;
}

export interface UpdateUsuarioInput {
  nombre?: string;
  email?: string;
  password?: string;
  rol?: UsuarioRol;
  activo?: boolean;
}

export interface PaginatedUsuarios {
  data: UsuarioItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const usuariosService = {
  getAll: async (params: {
    search?: string;
    page?: number;
    limit?: number;
    includeDeleted?: boolean;
  } = {}): Promise<PaginatedUsuarios> => {
    const query = new URLSearchParams();
    if (params.search) query.append('search', params.search);
    if (params.page) query.append('page', String(params.page));
    if (params.limit) query.append('limit', String(params.limit));
    if (params.includeDeleted !== undefined) {
      query.append('includeDeleted', String(params.includeDeleted));
    }
    const qs = query.toString();
    return fetchApi<PaginatedUsuarios>(`/usuarios${qs ? `?${qs}` : ''}`);
  },

  create: (data: CreateUsuarioInput): Promise<UsuarioItem> =>
    fetchApi<UsuarioItem>('/usuarios', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: UpdateUsuarioInput): Promise<UsuarioItem> =>
    fetchApi<UsuarioItem>(`/usuarios/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (id: string): Promise<void> =>
    fetchApi<void>(`/usuarios/${id}`, { method: 'DELETE' }),

  restore: (id: string): Promise<UsuarioItem> =>
    fetchApi<UsuarioItem>(`/usuarios/${id}/restore`, { method: 'PATCH' }),
};
