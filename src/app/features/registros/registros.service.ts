import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { GraphqlService } from '../../shared/services/graphql.service';
import {
  Cliente,
  Funcionario,
  PageResult,
  Propietario,
  Proveedor,
  RoleOption,
  Usuario,
} from './registros.models';

const PERSONA_FIELDS = 'id_persona nombre apellido documento email telefono direccion estado';

@Injectable({ providedIn: 'root' })
export class RegistrosService {
  private readonly graphql = inject(GraphqlService);

  listarClientes(filter: string, page = 0, size = 25): Observable<PageResult<Cliente>> {
    return this.graphql
      .query<{ listarClientesPaginado: PageResult<Cliente> }>(
        `query($filter: String, $page: Int!, $size: Int!) {
          listarClientesPaginado(page: $page, size: $size, filter: $filter) {
            content { id_cliente tipoCliente estado esInquilino persona { ${PERSONA_FIELDS} } }
            pageInfo { pageNumber pageSize totalElements totalPages last }
          }
        }`,
        { filter: filter || null, page, size },
      )
      .pipe(map((data) => data.listarClientesPaginado));
  }

  buscarCliente(id: string): Observable<Cliente | null> {
    return this.graphql
      .query<{ buscarClientePorId: Cliente | null }>(
        `query($id: ID!) { buscarClientePorId(id: $id) { id_cliente ruc tipoCliente observaciones estado esInquilino persona { ${PERSONA_FIELDS} } } }`,
        { id },
      )
      .pipe(map((data) => data.buscarClientePorId));
  }

  guardarCliente(id: string | null, input: unknown): Observable<Cliente> {
    const mutation = id
      ? `mutation($id: ID!, $input: ClienteInput!) { actualizarCliente(id: $id, input: $input) { id_cliente } }`
      : `mutation($input: ClienteInput!) { registrarCliente(input: $input) { id_cliente } }`;
    return this.graphql
      .mutate<Record<string, Cliente>>(mutation, id ? { id, input } : { input })
      .pipe(map((data) => data[id ? 'actualizarCliente' : 'registrarCliente']));
  }

  eliminarCliente(id: string): Observable<boolean> {
    return this.graphql
      .mutate<{ eliminarCliente: boolean }>(`mutation($id: ID!) { eliminarCliente(id: $id) }`, { id })
      .pipe(map((data) => data.eliminarCliente));
  }

  listarFuncionarios(filter: string, page = 0, size = 25): Observable<PageResult<Funcionario>> {
    return this.graphql
      .query<{ listarFuncionariosPaginado: PageResult<Funcionario> }>(
        `query($filter: String, $page: Int!, $size: Int!) {
          listarFuncionariosPaginado(page: $page, size: $size, filter: $filter) {
            content { id_funcionario sector tipoContrato estado usuario { id username } persona { ${PERSONA_FIELDS} } }
            pageInfo { pageNumber pageSize totalElements totalPages last }
          }
        }`,
        { filter: filter || null, page, size },
      )
      .pipe(map((data) => data.listarFuncionariosPaginado));
  }

  buscarFuncionario(id: string): Observable<Funcionario | null> {
    return this.graphql
      .query<{ buscarFuncionarioPorId: Funcionario | null }>(
        `query($id: ID!) {
          buscarFuncionarioPorId(id: $id) {
            id_funcionario sueldo sector tipoContrato fechaIngreso estado
            usuario { id username email activo }
            persona { ${PERSONA_FIELDS} }
          }
        }`,
        { id },
      )
      .pipe(map((data) => data.buscarFuncionarioPorId));
  }

  guardarFuncionario(id: string | null, input: unknown): Observable<Funcionario> {
    const mutation = id
      ? `mutation($id: ID!, $input: FuncionarioInput!) { actualizarFuncionario(id: $id, input: $input) { id_funcionario } }`
      : `mutation($input: FuncionarioInput!) { registrarFuncionario(input: $input) { id_funcionario } }`;
    return this.graphql
      .mutate<Record<string, Funcionario>>(mutation, id ? { id, input } : { input })
      .pipe(map((data) => data[id ? 'actualizarFuncionario' : 'registrarFuncionario']));
  }

  eliminarFuncionario(id: string): Observable<boolean> {
    return this.graphql
      .mutate<{ eliminarFuncionario: boolean }>(`mutation($id: ID!) { eliminarFuncionario(id: $id) }`, { id })
      .pipe(map((data) => data.eliminarFuncionario));
  }

  listarPropietarios(filter: string, page = 0, size = 25): Observable<PageResult<Propietario>> {
    return this.graphql
      .query<{ listarPropietariosPaginado: PageResult<Propietario> }>(
        `query($filter: String, $page: Int!, $size: Int!) {
          listarPropietariosPaginado(page: $page, size: $size, filter: $filter) {
            content { id_propietario tipoPropietario estado usuario { id username } persona { ${PERSONA_FIELDS} } }
            pageInfo { pageNumber pageSize totalElements totalPages last }
          }
        }`,
        { filter: filter || null, page, size },
      )
      .pipe(map((data) => data.listarPropietariosPaginado));
  }

  buscarPropietario(id: string): Observable<Propietario | null> {
    return this.graphql
      .query<{ buscarPropietarioPorId: Propietario | null }>(
        `query($id: ID!) {
          buscarPropietarioPorId(id: $id) {
            id_propietario ruc tipoPropietario observaciones estado
            usuario { id username email activo }
            persona { ${PERSONA_FIELDS} }
          }
        }`,
        { id },
      )
      .pipe(map((data) => data.buscarPropietarioPorId));
  }

  guardarPropietario(id: string | null, input: unknown): Observable<Propietario> {
    const mutation = id
      ? `mutation($id: ID!, $input: PropietarioInput!) { actualizarPropietario(id: $id, input: $input) { id_propietario } }`
      : `mutation($input: PropietarioInput!) { registrarPropietario(input: $input) { id_propietario } }`;
    return this.graphql
      .mutate<Record<string, Propietario>>(mutation, id ? { id, input } : { input })
      .pipe(map((data) => data[id ? 'actualizarPropietario' : 'registrarPropietario']));
  }

  eliminarPropietario(id: string): Observable<boolean> {
    return this.graphql
      .mutate<{ eliminarPropietario: boolean }>(`mutation($id: ID!) { eliminarPropietario(id: $id) }`, { id })
      .pipe(map((data) => data.eliminarPropietario));
  }

  listarProveedores(filter: string, page = 0, size = 25): Observable<PageResult<Proveedor>> {
    return this.graphql
      .query<{ listarProveedoresPaginado: PageResult<Proveedor> }>(
        `query($filter: String, $page: Int!, $size: Int!) {
          listarProveedoresPaginado(page: $page, size: $size, filter: $filter) {
            content { id_proveedor tipo_persona ruc nombre_completo telefono activo }
            pageInfo { pageNumber pageSize totalElements totalPages last }
          }
        }`,
        { filter: filter || null, page, size },
      )
      .pipe(map((data) => data.listarProveedoresPaginado));
  }

  buscarProveedor(id: string): Observable<Proveedor | null> {
    return this.graphql
      .query<{ proveedor: Proveedor | null }>(
        `query($id: ID!) {
          proveedor(id: $id) {
            id_proveedor tipo_persona nombre apellido razon_social nombre_comercial ruc documento
            direccion telefono email ciudad activo nombre_completo
          }
        }`,
        { id },
      )
      .pipe(map((data) => data.proveedor));
  }

  guardarProveedor(id: string | null, input: unknown): Observable<Proveedor> {
    const mutation = id
      ? `mutation($id: ID!, $input: ProveedorInput!) { actualizarProveedor(id: $id, input: $input) { id_proveedor } }`
      : `mutation($input: ProveedorInput!) { registrarProveedor(input: $input) { id_proveedor } }`;
    return this.graphql
      .mutate<Record<string, Proveedor>>(mutation, id ? { id, input } : { input })
      .pipe(map((data) => data[id ? 'actualizarProveedor' : 'registrarProveedor']));
  }

  eliminarProveedor(id: string): Observable<boolean> {
    return this.graphql
      .mutate<{ eliminarProveedor: boolean }>(`mutation($id: ID!) { eliminarProveedor(id: $id) }`, { id })
      .pipe(map((data) => data.eliminarProveedor));
  }

  listarUsuarios(filter: string, page = 0, size = 25): Observable<PageResult<Usuario>> {
    return this.graphql
      .query<{ listarUsuariosPaginado: PageResult<Usuario> }>(
        `query($filter: String, $page: Int!, $size: Int!) {
          listarUsuariosPaginado(page: $page, size: $size, filter: $filter) {
            content {
              id username email activo id_funcionario id_propietario
              funcionario { persona { nombre apellido } }
              propietario { persona { nombre apellido } }
            }
            pageInfo { pageNumber pageSize totalElements totalPages last }
          }
        }`,
        { filter: filter || null, page, size },
      )
      .pipe(map((data) => data.listarUsuariosPaginado));
  }

  buscarUsuario(id: string): Observable<Usuario | null> {
    return this.graphql
      .query<{ buscarUsuarioPorId: Usuario | null }>(
        `query($id: ID!) {
          buscarUsuarioPorId(id: $id) {
            id username email activo id_funcionario id_propietario
            funcionario { id_funcionario persona { nombre apellido documento } }
            propietario { id_propietario persona { nombre apellido documento } }
            roles { id descripcion }
          }
        }`,
        { id },
      )
      .pipe(map((data) => data.buscarUsuarioPorId));
  }

  guardarUsuario(id: string | null, input: unknown): Observable<Usuario> {
    const mutation = id
      ? `mutation($id: ID!, $input: UsuarioInput!) { actualizarUsuario(id: $id, input: $input) { id } }`
      : `mutation($input: UsuarioInput!) { registrarUsuario(input: $input) { id } }`;
    return this.graphql
      .mutate<Record<string, Usuario>>(mutation, id ? { id, input } : { input })
      .pipe(map((data) => data[id ? 'actualizarUsuario' : 'registrarUsuario']));
  }

  eliminarUsuario(id: string): Observable<boolean> {
    return this.graphql
      .mutate<{ eliminarUsuario: boolean }>(`mutation($id: ID!) { eliminarUsuario(id: $id) }`, { id })
      .pipe(map((data) => data.eliminarUsuario));
  }

  listarRoles(): Observable<RoleOption[]> {
    return this.graphql
      .query<{ listarRoles: RoleOption[] }>(`{ listarRoles { id descripcion } }`)
      .pipe(map((data) => data.listarRoles));
  }

  buscarRegistroPorDocumento(documento: string): Observable<import('./registros.models').RegistroDocumento | null> {
    return this.graphql
      .query<{ buscarRegistroPorDocumento: import('./registros.models').RegistroDocumento | null }>(
        `query($documento: String!) {
          buscarRegistroPorDocumento(documento: $documento) {
            persona { ${PERSONA_FIELDS} }
            cliente { id_cliente ruc tipoCliente observaciones estado esInquilino persona { ${PERSONA_FIELDS} } }
            funcionario { id_funcionario sueldo sector tipoContrato fechaIngreso estado persona { ${PERSONA_FIELDS} } }
            propietario { id_propietario ruc tipoPropietario observaciones estado persona { ${PERSONA_FIELDS} } }
            proveedor {
              id_proveedor tipo_persona nombre apellido razon_social nombre_comercial ruc documento
              direccion telefono email ciudad activo nombre_completo
            }
          }
        }`,
        { documento },
      )
      .pipe(map((data) => data.buscarRegistroPorDocumento));
  }
}
