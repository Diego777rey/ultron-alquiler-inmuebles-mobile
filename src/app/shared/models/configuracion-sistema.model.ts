export type CanalMobile = 'desarrollo' | 'produccion';
export type InstanciaMobile = 'desarrollo' | 'alquileres';

export interface BackendTarget {
  id: InstanciaMobile;
  label: string;
  baseUrl: string;
}

export type BackendCatalog = Record<InstanciaMobile, BackendTarget>;

export interface ConfiguracionSistema {
  canal: CanalMobile;
  instancia: InstanciaMobile;
  isConfigured: boolean;
}

export const CONFIGURACION_STORAGE_KEY = 'ultron-alquiler-mobile-configuracion-v1';

export const DEFAULT_CONFIGURACION: ConfiguracionSistema = {
  canal: 'desarrollo',
  instancia: 'desarrollo',
  isConfigured: false,
};

export function normalizeCanal(value: unknown): CanalMobile {
  return value === 'produccion' ? 'produccion' : 'desarrollo';
}

export function normalizeInstancia(value: unknown, canal: CanalMobile): InstanciaMobile {
  if (canal === 'desarrollo') {
    return 'desarrollo';
  }
  return 'alquileres';
}

export function readStoredConfiguracion(): ConfiguracionSistema | null {
  if (typeof localStorage === 'undefined') {
    return null;
  }

  const raw = localStorage.getItem(CONFIGURACION_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<ConfiguracionSistema>;
    const canal = normalizeCanal(parsed.canal);
    const instancia = normalizeInstancia(parsed.instancia, canal);
    return {
      canal,
      instancia,
      isConfigured: parsed.isConfigured === true,
    };
  } catch {
    return null;
  }
}

export function writeStoredConfiguracion(config: ConfiguracionSistema): void {
  if (typeof localStorage === 'undefined') {
    return;
  }
  localStorage.setItem(CONFIGURACION_STORAGE_KEY, JSON.stringify(config));
}

export function resolveInstanciaForCanal(
  canal: CanalMobile,
  instancia: InstanciaMobile,
): InstanciaMobile {
  return normalizeInstancia(instancia, canal);
}
