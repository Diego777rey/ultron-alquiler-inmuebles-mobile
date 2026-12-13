import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { GraphqlService } from '../../shared/services/graphql.service';
import { Cliente } from '../registros/registros.models';
import {
  Alquiler,
  Categoria,
  Cobro,
  Deuda,
  Inmueble,
  Inquilino,
  PageResult,
  TipoCategoria,
} from './inmuebles.models';

const PERSONA_FIELDS = 'id_persona nombre apellido documento email telefono direccion estado';
const CLIENTE_FIELDS = `id_cliente esInquilino estado persona { ${PERSONA_FIELDS} }`;
const CATEGORIA_FIELDS = 'id_categoria nombre tipo estado';
const ALQUILER_FIELDS = `
  id_alquiler idInmueble inmuebleNombre parte fechaInicio precio periodicidad
  cantidadInquilinos mesesPagados estado fechaFin
  cliente { ${CLIENTE_FIELDS} }
  inquilinos { id_inquilino idAlquiler cliente { ${CLIENTE_FIELDS} } }
`;
const INMUEBLE_FIELDS = `
  id_inmueble nombre ubicacion tipo tieneCasa precioCasa hectareasTotales hectareasMecanizada
  precioMecanizada hectareasPastura precioPastura hectareasBosque observaciones estado
  alquilado casaAlquilada pasturaAlquilada mecanizadaAlquilada cantidadInquilinosCasa
  categoriaCasa { ${CATEGORIA_FIELDS} }
  categoriaMecanizada { ${CATEGORIA_FIELDS} }
  categoriaPastura { ${CATEGORIA_FIELDS} }
  categoriaBosque { ${CATEGORIA_FIELDS} }
`;

@Injectable({ providedIn: 'root' })
export class InmueblesService {
  private readonly graphql = inject(GraphqlService);

  listarCategorias(tipo?: TipoCategoria | ''): Observable<Categoria[]> {
    return this.graphql
      .query<{ listarCategorias: Categoria[] }>(
        `query($tipo: String) { listarCategorias(tipo: $tipo) { ${CATEGORIA_FIELDS} } }`,
        { tipo: tipo || null },
      )
      .pipe(map((data) => data.listarCategorias));
  }

  listarCategoriasPaginado(filter: string, page = 0, size = 25): Observable<PageResult<Categoria>> {
    return this.graphql
      .query<{ listarCategoriasPaginado: PageResult<Categoria> }>(
        `query($filter: String, $page: Int!, $size: Int!) {
          listarCategoriasPaginado(page: $page, size: $size, filter: $filter) {
            content { ${CATEGORIA_FIELDS} }
            pageInfo { pageNumber pageSize totalElements totalPages last }
          }
        }`,
        { filter: filter || null, page, size },
      )
      .pipe(map((data) => data.listarCategoriasPaginado));
  }

  buscarCategoria(id: string): Observable<Categoria | null> {
    return this.graphql
      .query<{ buscarCategoriaPorId: Categoria | null }>(
        `query($id: ID!) { buscarCategoriaPorId(id: $id) { ${CATEGORIA_FIELDS} } }`,
        { id },
      )
      .pipe(map((data) => data.buscarCategoriaPorId));
  }

  guardarCategoria(id: string | null, input: unknown): Observable<Categoria> {
    const mutation = id
      ? `mutation($id: ID!, $input: CategoriaInput!) { actualizarCategoria(id: $id, input: $input) { id_categoria } }`
      : `mutation($input: CategoriaInput!) { registrarCategoria(input: $input) { id_categoria } }`;
    return this.graphql
      .mutate<Record<string, Categoria>>(mutation, id ? { id, input } : { input })
      .pipe(map((data) => data[id ? 'actualizarCategoria' : 'registrarCategoria']));
  }

  eliminarCategoria(id: string): Observable<boolean> {
    return this.graphql
      .mutate<{ eliminarCategoria: boolean }>(`mutation($id: ID!) { eliminarCategoria(id: $id) }`, { id })
      .pipe(map((data) => data.eliminarCategoria));
  }

  listarInmuebles(filter: string, page = 0, size = 25): Observable<PageResult<Inmueble>> {
    return this.graphql
      .query<{ listarInmueblesPaginado: PageResult<Inmueble> }>(
        `query($filter: String, $page: Int!, $size: Int!) {
          listarInmueblesPaginado(page: $page, size: $size, filter: $filter) {
            content { ${INMUEBLE_FIELDS} }
            pageInfo { pageNumber pageSize totalElements totalPages last }
          }
        }`,
        { filter: filter || null, page, size },
      )
      .pipe(map((data) => data.listarInmueblesPaginado));
  }

  buscarInmueble(id: string): Observable<Inmueble | null> {
    return this.graphql
      .query<{ buscarInmueblePorId: Inmueble | null }>(
        `query($id: ID!) {
          buscarInmueblePorId(id: $id) {
            ${INMUEBLE_FIELDS}
            alquileres { ${ALQUILER_FIELDS} }
          }
        }`,
        { id },
      )
      .pipe(map((data) => data.buscarInmueblePorId));
  }

  guardarInmueble(id: string | null, input: unknown): Observable<Inmueble> {
    const mutation = id
      ? `mutation($id: ID!, $input: InmuebleInput!) { actualizarInmueble(id: $id, input: $input) { id_inmueble } }`
      : `mutation($input: InmuebleInput!) { registrarInmueble(input: $input) { id_inmueble } }`;
    return this.graphql
      .mutate<Record<string, Inmueble>>(mutation, id ? { id, input } : { input })
      .pipe(map((data) => data[id ? 'actualizarInmueble' : 'registrarInmueble']));
  }

  eliminarInmueble(id: string): Observable<boolean> {
    return this.graphql
      .mutate<{ eliminarInmueble: boolean }>(`mutation($id: ID!) { eliminarInmueble(id: $id) }`, { id })
      .pipe(map((data) => data.eliminarInmueble));
  }

  registrarAlquiler(input: unknown): Observable<Alquiler> {
    return this.graphql
      .mutate<{ registrarAlquiler: Alquiler }>(
        `mutation($input: AlquilerInput!) { registrarAlquiler(input: $input) { ${ALQUILER_FIELDS} } }`,
        { input },
      )
      .pipe(map((data) => data.registrarAlquiler));
  }

  finalizarAlquiler(id: string): Observable<Alquiler> {
    return this.graphql
      .mutate<{ finalizarAlquiler: Alquiler }>(
        `mutation($id: ID!) { finalizarAlquiler(id: $id) { id_alquiler estado } }`,
        { id },
      )
      .pipe(map((data) => data.finalizarAlquiler));
  }

  listarAlquileresActivos(): Observable<Alquiler[]> {
    return this.graphql
      .query<{ listarAlquileresActivos: Alquiler[] }>(
        `{ listarAlquileresActivos { ${ALQUILER_FIELDS} } }`,
      )
      .pipe(map((data) => data.listarAlquileresActivos));
  }

  listarInquilinos(): Observable<Inquilino[]> {
    return this.graphql
      .query<{ listarInquilinos: Inquilino[] }>(
        `{ listarInquilinos { id_inquilino idAlquiler inmuebleNombre parte cliente { ${CLIENTE_FIELDS} } } }`,
      )
      .pipe(map((data) => data.listarInquilinos));
  }

  listarInquilinosPaginado(filter: string, page = 0, size = 25): Observable<PageResult<Inquilino>> {
    return this.graphql
      .query<{ listarInquilinosPaginado: PageResult<Inquilino> }>(
        `query($filter: String, $page: Int!, $size: Int!) {
          listarInquilinosPaginado(page: $page, size: $size, filter: $filter) {
            content { id_inquilino idAlquiler inmuebleNombre parte cliente { ${CLIENTE_FIELDS} } }
            pageInfo { pageNumber pageSize totalElements totalPages last }
          }
        }`,
        { filter: filter || null, page, size },
      )
      .pipe(map((data) => data.listarInquilinosPaginado));
  }

  registrarInquilino(idAlquiler: string, idCliente: string): Observable<Inquilino> {
    return this.graphql
      .mutate<{ registrarInquilino: Inquilino }>(
        `mutation($idAlquiler: ID!, $idCliente: ID!) {
          registrarInquilino(idAlquiler: $idAlquiler, idCliente: $idCliente) {
            id_inquilino idAlquiler cliente { ${CLIENTE_FIELDS} }
          }
        }`,
        { idAlquiler, idCliente },
      )
      .pipe(map((data) => data.registrarInquilino));
  }

  eliminarInquilino(id: string): Observable<boolean> {
    return this.graphql
      .mutate<{ eliminarInquilino: boolean }>(`mutation($id: ID!) { eliminarInquilino(id: $id) }`, { id })
      .pipe(map((data) => data.eliminarInquilino));
  }

  listarClientes(): Observable<Cliente[]> {
    return this.graphql
      .query<{ listarClientesPaginado: PageResult<Cliente> }>(
        `query {
          listarClientesPaginado(page: 0, size: 100, filter: null) {
            content { ${CLIENTE_FIELDS} }
          }
        }`,
      )
      .pipe(map((data) => data.listarClientesPaginado.content));
  }

  deudasPendientes(idCliente: string): Observable<Deuda[]> {
    return this.graphql
      .query<{ deudasPendientesCliente: Deuda[] }>(
        `query($idCliente: ID!) {
          deudasPendientesCliente(idCliente: $idCliente) {
            id_deuda idAlquiler inmuebleNombre parte periodo monto tarifa
            mesInicio mesesPagados periodicidad estado
          }
        }`,
        { idCliente },
      )
      .pipe(map((data) => data.deudasPendientesCliente));
  }

  cobrarDeudas(idCliente: string, idsDeuda: string[], idCaja: string): Observable<Cobro> {
    return this.graphql
      .mutate<{ cobrarDeudas: Cobro }>(
        `mutation($idCliente: ID!, $idsDeuda: [ID!]!, $idCaja: ID!) {
          cobrarDeudas(idCliente: $idCliente, idsDeuda: $idsDeuda, idCaja: $idCaja) {
            id_cobro idCliente idCaja fecha monto
          }
        }`,
        { idCliente, idsDeuda, idCaja },
      )
      .pipe(map((data) => data.cobrarDeudas));
  }
}
