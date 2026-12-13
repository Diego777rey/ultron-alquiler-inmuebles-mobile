import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { GraphqlService } from '../../shared/services/graphql.service';
import { PageResult } from '../inmuebles/inmuebles.models';
import { Caja, MovimientoCaja } from './cajas.models';

const CAJA_FIELDS = 'id_caja nombre saldo estado fechaCreacion';
const MOVIMIENTO_FIELDS = `
  id_movimiento idCaja cajaNombre tipo monto saldoAnterior saldoPosterior
  motivo idCobro idCajaContraparte cajaContraparteNombre idTransferencia fecha
`;

@Injectable({ providedIn: 'root' })
export class CajasService {
  private readonly graphql = inject(GraphqlService);

  listar(): Observable<Caja[]> {
    return this.graphql
      .query<{ listarCajas: Caja[] }>(`{ listarCajas { ${CAJA_FIELDS} } }`)
      .pipe(map((data) => data.listarCajas));
  }

  listarPaginado(page = 0, size = 25): Observable<PageResult<Caja>> {
    return this.graphql
      .query<{ listarCajasPaginado: PageResult<Caja> }>(
        `query($page: Int!, $size: Int!) {
          listarCajasPaginado(page: $page, size: $size) {
            content { ${CAJA_FIELDS} }
            pageInfo { pageNumber pageSize totalElements totalPages last }
          }
        }`,
        { page, size },
      )
      .pipe(map((data) => data.listarCajasPaginado));
  }

  listarActivas(): Observable<Caja[]> {
    return this.graphql
      .query<{ listarCajasActivas: Caja[] }>(`{ listarCajasActivas { ${CAJA_FIELDS} } }`)
      .pipe(map((data) => data.listarCajasActivas));
  }

  buscar(id: string): Observable<Caja | null> {
    return this.graphql
      .query<{ buscarCajaPorId: Caja | null }>(
        `query($id: ID!) { buscarCajaPorId(id: $id) { ${CAJA_FIELDS} } }`,
        { id },
      )
      .pipe(map((data) => data.buscarCajaPorId));
  }

  historial(idCaja: string, page: number, size = 25): Observable<PageResult<MovimientoCaja>> {
    return this.graphql
      .query<{ historialMovimientosCaja: PageResult<MovimientoCaja> }>(
        `query($idCaja: ID!, $page: Int!, $size: Int!) {
          historialMovimientosCaja(idCaja: $idCaja, page: $page, size: $size) {
            content { ${MOVIMIENTO_FIELDS} }
            pageInfo { pageNumber pageSize totalElements totalPages last }
          }
        }`,
        { idCaja, page, size },
      )
      .pipe(map((data) => data.historialMovimientosCaja));
  }

  guardar(id: string | null, input: unknown): Observable<Caja> {
    const mutation = id
      ? `mutation($id: ID!, $input: CajaInput!) { actualizarCaja(id: $id, input: $input) { id_caja } }`
      : `mutation($input: CajaInput!) { registrarCaja(input: $input) { id_caja } }`;
    return this.graphql
      .mutate<Record<string, Caja>>(mutation, id ? { id, input } : { input })
      .pipe(map((data) => data[id ? 'actualizarCaja' : 'registrarCaja']));
  }

  eliminar(id: string): Observable<boolean> {
    return this.graphql
      .mutate<{ eliminarCaja: boolean }>(`mutation($id: ID!) { eliminarCaja(id: $id) }`, { id })
      .pipe(map((data) => data.eliminarCaja));
  }

  ingreso(input: unknown): Observable<MovimientoCaja> {
    return this.movimiento('registrarIngresoCaja', input);
  }

  egreso(input: unknown): Observable<MovimientoCaja> {
    return this.movimiento('registrarEgresoCaja', input);
  }

  gasto(input: unknown): Observable<MovimientoCaja> {
    return this.movimiento('registrarGastoCaja', input);
  }

  transferir(input: unknown): Observable<MovimientoCaja[]> {
    return this.graphql
      .mutate<{ transferirCaja: MovimientoCaja[] }>(
        `mutation($input: TransferenciaCajaInput!) {
          transferirCaja(input: $input) { ${MOVIMIENTO_FIELDS} }
        }`,
        { input },
      )
      .pipe(map((data) => data.transferirCaja));
  }

  private movimiento(nombre: string, input: unknown): Observable<MovimientoCaja> {
    return this.graphql
      .mutate<Record<string, MovimientoCaja>>(
        `mutation($input: MovimientoCajaInput!) {
          ${nombre}(input: $input) { ${MOVIMIENTO_FIELDS} }
        }`,
        { input },
      )
      .pipe(map((data) => data[nombre]));
  }
}
