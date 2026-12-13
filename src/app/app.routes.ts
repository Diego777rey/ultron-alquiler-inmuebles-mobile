import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guard';
import { MobileLayout } from './layouts/mobile-layout/mobile-layout';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'login',
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/login/pantalla-login/pantalla-login').then((m) => m.PantallaLogin),
  },
  {
    path: '',
    component: MobileLayout,
    canActivate: [authGuard],
    children: [
      {
        path: 'home',
        loadComponent: () => import('./features/home/home-page/home-page').then((m) => m.HomePage),
      },
      {
        path: 'clientes',
        data: { entidad: 'clientes' },
        loadComponent: () =>
          import('./features/registros/registro-list-page').then((m) => m.RegistroListPage),
      },
      {
        path: 'clientes/nuevo',
        data: { entidad: 'clientes' },
        loadComponent: () =>
          import('./features/registros/persona-form-page').then((m) => m.PersonaFormPage),
      },
      {
        path: 'clientes/:id',
        data: { entidad: 'clientes' },
        loadComponent: () =>
          import('./features/registros/registro-detail-page').then((m) => m.RegistroDetailPage),
      },
      {
        path: 'clientes/:id/editar',
        data: { entidad: 'clientes' },
        loadComponent: () =>
          import('./features/registros/persona-form-page').then((m) => m.PersonaFormPage),
      },
      {
        path: 'funcionarios',
        data: { entidad: 'funcionarios' },
        loadComponent: () =>
          import('./features/registros/registro-list-page').then((m) => m.RegistroListPage),
      },
      {
        path: 'funcionarios/nuevo',
        data: { entidad: 'funcionarios' },
        loadComponent: () =>
          import('./features/registros/persona-form-page').then((m) => m.PersonaFormPage),
      },
      {
        path: 'funcionarios/:id',
        data: { entidad: 'funcionarios' },
        loadComponent: () =>
          import('./features/registros/registro-detail-page').then((m) => m.RegistroDetailPage),
      },
      {
        path: 'funcionarios/:id/editar',
        data: { entidad: 'funcionarios' },
        loadComponent: () =>
          import('./features/registros/persona-form-page').then((m) => m.PersonaFormPage),
      },
      {
        path: 'propietarios',
        data: { entidad: 'propietarios' },
        loadComponent: () =>
          import('./features/registros/registro-list-page').then((m) => m.RegistroListPage),
      },
      {
        path: 'propietarios/nuevo',
        data: { entidad: 'propietarios' },
        loadComponent: () =>
          import('./features/registros/persona-form-page').then((m) => m.PersonaFormPage),
      },
      {
        path: 'propietarios/:id',
        data: { entidad: 'propietarios' },
        loadComponent: () =>
          import('./features/registros/registro-detail-page').then((m) => m.RegistroDetailPage),
      },
      {
        path: 'propietarios/:id/editar',
        data: { entidad: 'propietarios' },
        loadComponent: () =>
          import('./features/registros/persona-form-page').then((m) => m.PersonaFormPage),
      },
      {
        path: 'proveedores',
        data: { entidad: 'proveedores' },
        loadComponent: () =>
          import('./features/registros/registro-list-page').then((m) => m.RegistroListPage),
      },
      {
        path: 'proveedores/nuevo',
        loadComponent: () =>
          import('./features/registros/proveedor-form-page').then((m) => m.ProveedorFormPage),
      },
      {
        path: 'proveedores/:id',
        data: { entidad: 'proveedores' },
        loadComponent: () =>
          import('./features/registros/registro-detail-page').then((m) => m.RegistroDetailPage),
      },
      {
        path: 'proveedores/:id/editar',
        loadComponent: () =>
          import('./features/registros/proveedor-form-page').then((m) => m.ProveedorFormPage),
      },
      {
        path: 'usuarios',
        data: { entidad: 'usuarios' },
        loadComponent: () =>
          import('./features/registros/registro-list-page').then((m) => m.RegistroListPage),
      },
      {
        path: 'usuarios/nuevo',
        loadComponent: () =>
          import('./features/registros/usuario-form-page').then((m) => m.UsuarioFormPage),
      },
      {
        path: 'usuarios/:id',
        data: { entidad: 'usuarios' },
        loadComponent: () =>
          import('./features/registros/registro-detail-page').then((m) => m.RegistroDetailPage),
      },
      {
        path: 'usuarios/:id/editar',
        loadComponent: () =>
          import('./features/registros/usuario-form-page').then((m) => m.UsuarioFormPage),
      },
      {
        path: 'inmuebles',
        loadComponent: () =>
          import('./features/inmuebles/inmueble-list-page').then((m) => m.InmuebleListPage),
      },
      {
        path: 'inmuebles/nuevo',
        loadComponent: () =>
          import('./features/inmuebles/inmueble-form-page').then((m) => m.InmuebleFormPage),
      },
      {
        path: 'inmuebles/:id/alquilar',
        loadComponent: () =>
          import('./features/inmuebles/alquiler-form-page').then((m) => m.AlquilerFormPage),
      },
      {
        path: 'inmuebles/:id',
        loadComponent: () =>
          import('./features/inmuebles/inmueble-detail-page').then((m) => m.InmuebleDetailPage),
      },
      {
        path: 'inmuebles/:id/editar',
        loadComponent: () =>
          import('./features/inmuebles/inmueble-form-page').then((m) => m.InmuebleFormPage),
      },
      {
        path: 'categorias',
        loadComponent: () =>
          import('./features/inmuebles/categoria-list-page').then((m) => m.CategoriaListPage),
      },
      {
        path: 'categorias/nuevo',
        loadComponent: () =>
          import('./features/inmuebles/categoria-form-page').then((m) => m.CategoriaFormPage),
      },
      {
        path: 'categorias/:id',
        loadComponent: () =>
          import('./features/inmuebles/categoria-detail-page').then((m) => m.CategoriaDetailPage),
      },
      {
        path: 'categorias/:id/editar',
        loadComponent: () =>
          import('./features/inmuebles/categoria-form-page').then((m) => m.CategoriaFormPage),
      },
      {
        path: 'inquilinos',
        loadComponent: () =>
          import('./features/inmuebles/inquilino-list-page').then((m) => m.InquilinoListPage),
      },
      {
        path: 'inquilinos/nuevo',
        loadComponent: () =>
          import('./features/inmuebles/inquilino-form-page').then((m) => m.InquilinoFormPage),
      },
      {
        path: 'cobros',
        loadComponent: () => import('./features/cobros/cobros-page').then((m) => m.CobrosPage),
      },
      {
        path: 'cajas',
        loadComponent: () => import('./features/cajas/caja-list-page').then((m) => m.CajaListPage),
      },
      {
        path: 'cajas/nuevo',
        loadComponent: () => import('./features/cajas/caja-form-page').then((m) => m.CajaFormPage),
      },
      {
        path: 'cajas/:id',
        loadComponent: () => import('./features/cajas/caja-detail-page').then((m) => m.CajaDetailPage),
      },
      {
        path: 'cajas/:id/editar',
        loadComponent: () => import('./features/cajas/caja-form-page').then((m) => m.CajaFormPage),
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];
