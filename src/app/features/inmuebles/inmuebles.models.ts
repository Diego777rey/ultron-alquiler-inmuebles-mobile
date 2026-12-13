import { Cliente, nombrePersona } from '../registros/registros.models';

export type TipoCategoria = 'CASA' | 'PASTURA' | 'BOSQUE' | 'MECANIZADA';
export type TipoInmueble = 'TERRENO' | 'LOTE';
export type ParteAlquiler = 'CASA' | 'PASTURA' | 'MECANIZADA';
export type Periodicidad = 'MENSUAL' | 'SEMESTRAL' | 'ANUAL';

export interface Categoria {
  id_categoria: string;
  nombre: string;
  tipo: TipoCategoria;
  estado?: boolean | null;
}

export interface Inquilino {
  id_inquilino: string;
  idAlquiler: string;
  inmuebleNombre?: string | null;
  parte?: string | null;
  cliente: Cliente;
}

export interface Alquiler {
  id_alquiler: string;
  idInmueble: string;
  inmuebleNombre?: string | null;
  parte: ParteAlquiler;
  cliente: Cliente;
  fechaInicio?: string | null;
  precio?: number | null;
  periodicidad?: Periodicidad | null;
  cantidadInquilinos?: number | null;
  mesesPagados?: number | null;
  estado?: string | null;
  fechaFin?: string | null;
  inquilinos?: Inquilino[] | null;
}

export interface Inmueble {
  id_inmueble: string;
  nombre: string;
  ubicacion?: string | null;
  tipo: TipoInmueble;
  tieneCasa?: boolean | null;
  categoriaCasa?: Categoria | null;
  precioCasa?: number | null;
  hectareasTotales?: number | null;
  categoriaMecanizada?: Categoria | null;
  hectareasMecanizada?: number | null;
  precioMecanizada?: number | null;
  categoriaPastura?: Categoria | null;
  hectareasPastura?: number | null;
  precioPastura?: number | null;
  categoriaBosque?: Categoria | null;
  hectareasBosque?: number | null;
  observaciones?: string | null;
  estado?: boolean | null;
  alquilado?: boolean | null;
  casaAlquilada?: boolean | null;
  pasturaAlquilada?: boolean | null;
  mecanizadaAlquilada?: boolean | null;
  cantidadInquilinosCasa?: number | null;
  alquileres?: Alquiler[] | null;
}

export interface Deuda {
  id_deuda: string;
  idAlquiler: string;
  inmuebleNombre?: string | null;
  parte?: string | null;
  periodo?: string | null;
  monto?: number | null;
  tarifa?: number | null;
  mesInicio?: string | null;
  mesesPagados?: number | null;
  periodicidad?: string | null;
  estado?: string | null;
}

export interface Cobro {
  id_cobro: string;
  idCliente: string;
  idCaja?: string | null;
  fecha?: string | null;
  monto?: number | null;
}

export interface PageResult<T> {
  content: T[];
  pageInfo: {
    pageNumber: number;
    pageSize: number;
    totalElements: number;
    totalPages: number;
    last: boolean;
  };
}

export function etiquetaAlquiler(inmueble: Inmueble): string {
  return inmueble.alquilado ? 'Alquilado' : 'Sin alquilar';
}

export function nombreCliente(cliente: Cliente | null | undefined): string {
  return cliente ? nombrePersona(cliente.persona) : '';
}

export function formatoMonto(value: number | null | undefined): string {
  if (value == null || Number.isNaN(Number(value))) {
    return '—';
  }
  return new Intl.NumberFormat('es-PY', { maximumFractionDigits: 0 }).format(Number(value));
}
