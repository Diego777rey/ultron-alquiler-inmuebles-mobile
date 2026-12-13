import { BackendCatalog } from '../app/shared/models/configuracion-sistema.model';

export const environment = {
  production: false,
  catalog: {
    desarrollo: {
      id: 'desarrollo',
      label: 'Desarrollo',
      baseUrl: 'http://localhost:8083',
    },
    alquileres: {
      id: 'alquileres',
      label: 'alquileres',
      baseUrl: 'http://localhost:8083',
    },
  } satisfies BackendCatalog,
};
