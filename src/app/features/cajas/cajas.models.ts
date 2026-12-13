export interface Caja {
  id_caja: string;
  nombre: string;
  saldo?: number | null;
  estado?: boolean | null;
  fechaCreacion?: string | null;
}

export interface MovimientoCaja {
  id_movimiento: string;
  idCaja: string;
  cajaNombre?: string | null;
  tipo: string;
  monto?: number | null;
  saldoAnterior?: number | null;
  saldoPosterior?: number | null;
  motivo?: string | null;
  idCobro?: string | null;
  idCajaContraparte?: string | null;
  cajaContraparteNombre?: string | null;
  idTransferencia?: string | null;
  fecha?: string | null;
}

export function etiquetaMovimiento(tipo: string): string {
  switch (tipo) {
    case 'COBRO':
      return 'Cobro de alquiler';
    case 'INGRESO':
      return 'Ingreso manual';
    case 'EGRESO':
      return 'Egreso manual';
    case 'GASTO':
      return 'Gasto';
    case 'TRANSFERENCIA_ENTRADA':
      return 'Transferencia recibida';
    case 'TRANSFERENCIA_SALIDA':
      return 'Transferencia enviada';
    default:
      return tipo;
  }
}

export function esIngreso(tipo: string): boolean {
  return tipo === 'COBRO' || tipo === 'INGRESO' || tipo === 'TRANSFERENCIA_ENTRADA';
}
