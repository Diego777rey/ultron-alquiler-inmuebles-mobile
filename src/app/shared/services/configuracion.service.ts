import { Injectable, computed, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import {
  CanalMobile,
  ConfiguracionSistema,
  DEFAULT_CONFIGURACION,
  InstanciaMobile,
  readStoredConfiguracion,
  resolveInstanciaForCanal,
  writeStoredConfiguracion,
} from '../models/configuracion-sistema.model';

@Injectable({
  providedIn: 'root',
})
export class ConfiguracionService {
  readonly configuracion = signal<ConfiguracionSistema>(
    readStoredConfiguracion() ?? { ...DEFAULT_CONFIGURACION },
  );

  readonly labelActual = computed(() => {
    const cfg = this.configuracion();
    const instancia = resolveInstanciaForCanal(cfg.canal, cfg.instancia);
    return environment.catalog[instancia].label;
  });

  readonly instanciasProduccion = [environment.catalog.alquileres] as const;

  save(partial: { canal: CanalMobile; instancia: InstanciaMobile }): void {
    const canal = partial.canal;
    const instancia = resolveInstanciaForCanal(canal, partial.instancia);
    const next: ConfiguracionSistema = {
      canal,
      instancia,
      isConfigured: true,
    };
    writeStoredConfiguracion(next);
    this.configuracion.set(next);
  }
}
