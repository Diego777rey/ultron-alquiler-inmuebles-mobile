import { environment } from '../../environments/environment';
import {
  DEFAULT_CONFIGURACION,
  InstanciaMobile,
  readStoredConfiguracion,
  resolveInstanciaForCanal,
} from '../shared/models/configuracion-sistema.model';

function resolveInstancia(): InstanciaMobile {
  const stored = readStoredConfiguracion();
  if (!stored) {
    return DEFAULT_CONFIGURACION.instancia;
  }
  return resolveInstanciaForCanal(stored.canal, stored.instancia);
}

function resolveApiBaseUrl(): string {
  const instancia = resolveInstancia();
  return environment.catalog[instancia].baseUrl.replace(/\/$/, '');
}

export function resolveBackendLabel(): string {
  const instancia = resolveInstancia();
  return environment.catalog[instancia].label;
}

export const API_CONFIG = {
  get baseUrl(): string {
    return resolveApiBaseUrl();
  },
  get authLoginEndpoint(): string {
    return `${resolveApiBaseUrl()}/api/auth/login`;
  },
  get healthEndpoint(): string {
    return `${resolveApiBaseUrl()}/api/health`;
  },
  get graphqlEndpoint(): string {
    return `${resolveApiBaseUrl()}/graphql`;
  },
};
