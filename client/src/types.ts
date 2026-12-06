export type Rol = 'admin' | 'soporte';

export interface Categoria {
  id: string;
  nombre: string;
  descripcion: string | null;
}

export interface Dispositivo {
  id: string;
  nombre: string;
  tipo: string;
  serial: string;
  disponible: boolean;
  categoria: Categoria | null;
  creadoPorId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MetaPaginacion {
  total: number;
  page: number;
  lastPage: number;
  limit: number;
}

export interface RespuestaPaginada<T> {
  data: T[];
  meta: MetaPaginacion;
}

export interface ConsultaDispositivos {
  page?: number;
  limit?: number;
  search?: string;
  order?: 'ASC' | 'DESC';
}

export interface DatosDispositivo {
  nombre: string;
  tipo: string;
  serial: string;
  disponible: boolean;
  categoriaId: string;
}
