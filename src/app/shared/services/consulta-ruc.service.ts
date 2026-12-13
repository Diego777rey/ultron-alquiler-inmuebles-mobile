import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { GraphqlService } from './graphql.service';

export interface ContribuyenteRuc {
  ruc: string;
  documento: string;
  razonSocial: string;
  nombre: string;
  estado: string | null;
  activo: boolean;
  personaJuridica: boolean;
  entidadPublica: boolean;
}

const FORMATO_RUC = /^\d{1,8}(-\d)?$/;
const DIGITOS_MINIMOS = 5;

export function esRucConsultable(valor: string | null | undefined): boolean {
  const limpio = normalizarRuc(valor);
  return FORMATO_RUC.test(limpio) && limpio.split('-')[0].length >= DIGITOS_MINIMOS;
}

export function normalizarRuc(valor: string | null | undefined): string {
  return (valor ?? '').replace(/[\s.]/g, '');
}

export function datosDesdeSet(contribuyente: ContribuyenteRuc): {
  nombre: string;
  apellido: string;
  tipoPersona: 'FISICA' | 'JURIDICA';
  tipoRegistro: 'PERSONA FISICA' | 'PERSONA JURIDICA';
} {
  if (contribuyente.personaJuridica) {
    return {
      nombre: (contribuyente.razonSocial || contribuyente.nombre || '').trim(),
      apellido: '',
      tipoPersona: 'JURIDICA',
      tipoRegistro: 'PERSONA JURIDICA',
    };
  }
  const razon = (contribuyente.razonSocial || '').trim();
  const coma = razon.indexOf(',');
  if (coma >= 0) {
    return {
      nombre: razon.slice(coma + 1).trim(),
      apellido: razon.slice(0, coma).trim(),
      tipoPersona: 'FISICA',
      tipoRegistro: 'PERSONA FISICA',
    };
  }
  return {
    nombre: (contribuyente.nombre || razon).trim(),
    apellido: '',
    tipoPersona: 'FISICA',
    tipoRegistro: 'PERSONA FISICA',
  };
}

@Injectable({ providedIn: 'root' })
export class ConsultaRucService {
  private readonly graphql = inject(GraphqlService);

  consultar(ruc: string): Observable<ContribuyenteRuc | null> {
    return this.graphql
      .query<{ consultarRuc: ContribuyenteRuc | null }>(
        `query($ruc: String!) {
          consultarRuc(ruc: $ruc) {
            ruc documento razonSocial nombre estado activo personaJuridica entidadPublica
          }
        }`,
        { ruc: normalizarRuc(ruc) },
      )
      .pipe(map((data) => data.consultarRuc));
  }
}
