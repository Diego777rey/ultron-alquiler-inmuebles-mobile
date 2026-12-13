export interface Persona {
  id_persona?: string;
  nombre: string;
  apellido?: string | null;
  documento: string;
  email?: string | null;
  telefono?: string | null;
  direccion?: string | null;
  estado?: string | null;
}

export interface UsuarioResumen {
  id: string;
  username: string;
  email?: string | null;
  activo?: boolean | null;
}

export interface Cliente {
  id_cliente: string;
  persona: Persona;
  ruc?: string | null;
  tipoCliente?: string | null;
  observaciones?: string | null;
  estado?: boolean | null;
  esInquilino?: boolean | null;
}

export interface Funcionario {
  id_funcionario: string;
  persona: Persona;
  sueldo?: number | null;
  sector?: string | null;
  tipoContrato?: string | null;
  fechaIngreso?: string | null;
  estado?: boolean | null;
  usuario?: UsuarioResumen | null;
}

export interface Propietario {
  id_propietario: string;
  persona: Persona;
  ruc?: string | null;
  tipoPropietario?: string | null;
  observaciones?: string | null;
  estado?: boolean | null;
  usuario?: UsuarioResumen | null;
}

export interface Proveedor {
  id_proveedor: string;
  tipo_persona: string;
  nombre?: string | null;
  apellido?: string | null;
  razon_social?: string | null;
  nombre_comercial?: string | null;
  ruc: string;
  documento?: string | null;
  direccion?: string | null;
  telefono?: string | null;
  email?: string | null;
  ciudad?: string | null;
  activo?: boolean | null;
  nombre_completo?: string | null;
}

export interface Usuario {
  id: string;
  username: string;
  email?: string | null;
  activo?: boolean | null;
  id_funcionario?: string | null;
  id_propietario?: string | null;
  funcionario?: Funcionario | null;
  propietario?: Propietario | null;
  roles?: RoleOption[] | null;
}

export interface RoleOption {
  id: string;
  descripcion: string;
}

export interface RegistroDocumento {
  persona?: Persona | null;
  cliente?: Cliente | null;
  funcionario?: Funcionario | null;
  propietario?: Propietario | null;
  proveedor?: Proveedor | null;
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

export function nombrePersona(persona: Persona | null | undefined): string {
  if (!persona) {
    return '';
  }
  return [persona.nombre, persona.apellido].filter(Boolean).join(' ').trim();
}
