import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { RegistrosService } from './registros.service';
import { Cliente, Funcionario, PageResult, Propietario, Proveedor, Usuario, nombrePersona } from './registros.models';
import { GraphqlRequestError } from '../../shared/services/graphql.service';
import { DEFAULT_PAGE_SIZE, ListPager, PageSize } from '../../shared/components/list-pager';

type Entidad = 'clientes' | 'funcionarios' | 'propietarios' | 'proveedores' | 'usuarios';

interface Row {
  id: string;
  title: string;
  meta: string;
  tag?: string;
}

@Component({
  selector: 'app-registro-list-page',
  imports: [RouterLink, FormsModule, ListPager],
  template: `
    <section>
      <header class="page-header">
        <a class="back-link" routerLink="/home" aria-label="Volver al inicio">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path fill="currentColor" d="M15.4 5.4 8.8 12l6.6 6.6-1.4 1.4L6 12l8-8z" />
          </svg>
        </a>
        <h1>{{ title() }}</h1>
      </header>

      <div class="toolbar">
        <label class="glass-field">
          <svg class="field-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path
              fill="currentColor"
              d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14"
            />
          </svg>
          <input
            type="search"
            [ngModel]="filter()"
            (ngModelChange)="onFilter($event)"
            placeholder="Buscar"
            aria-label="Buscar registros"
          />
        </label>
        <a class="btn-cta" [routerLink]="nuevoLink()">Nuevo</a>
      </div>

      @if (loading()) {
        <p class="state-card glass-panel">Cargando…</p>
      } @else if (error()) {
        <div class="state-card glass-panel">
          <p>{{ error() }}</p>
          <button type="button" class="btn-cta" (click)="reload()">Reintentar</button>
        </div>
      } @else if (rows().length === 0) {
        <p class="state-card glass-panel">Todavía no hay registros.</p>
      } @else {
        <app-list-pager
          [page]="pagina()"
          [size]="tamanio()"
          [totalPages]="totalPaginas()"
          [last]="ultima()"
          (pageChange)="cambiarPagina($event)"
          (sizeChange)="cambiarTamanio($event)"
        />
        <div class="record-list">
          @for (row of rows(); track row.id) {
            <a class="record-card glass-panel" [routerLink]="['/', entidad(), row.id]">
              <strong>{{ row.title }}</strong>
              <span class="record-meta">{{ row.meta }}</span>
              @if (row.tag) {
                <span class="record-tag">{{ row.tag }}</span>
              }
            </a>
          }
        </div>
      }
    </section>
  `,
})
export class RegistroListPage {
  private readonly route = inject(ActivatedRoute);
  private readonly registros = inject(RegistrosService);

  readonly entidad = signal<Entidad>('clientes');
  readonly filter = signal('');
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly rows = signal<Row[]>([]);
  readonly pagina = signal(0);
  readonly tamanio = signal<PageSize>(DEFAULT_PAGE_SIZE);
  readonly totalPaginas = signal(1);
  readonly ultima = signal(true);

  readonly title = computed(() => {
    switch (this.entidad()) {
      case 'funcionarios':
        return 'Funcionarios';
      case 'propietarios':
        return 'Propietarios';
      case 'proveedores':
        return 'Proveedores';
      case 'usuarios':
        return 'Usuarios';
      default:
        return 'Clientes';
    }
  });

  readonly nuevoLink = computed(() => `/${this.entidad()}/nuevo`);

  constructor() {
    const entidad = this.route.snapshot.data['entidad'] as Entidad;
    this.entidad.set(entidad);
    this.reload();
  }

  onFilter(value: string): void {
    this.filter.set(value);
    this.pagina.set(0);
    this.reload();
  }

  cambiarPagina(page: number): void {
    if (page < 0 || page >= this.totalPaginas()) {
      return;
    }
    this.pagina.set(page);
    this.reload();
  }

  cambiarTamanio(size: PageSize): void {
    this.tamanio.set(size);
    this.pagina.set(0);
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.error.set(null);
    const filter = this.filter().trim();
    const entidad = this.entidad();

    const done = (page: PageResult<unknown>) => {
      this.rows.set(this.toRows(entidad, page.content));
      this.totalPaginas.set(Math.max(page.pageInfo.totalPages, 1));
      this.ultima.set(page.pageInfo.last || page.content.length === 0);
      this.loading.set(false);
    };
    const fail = (err: unknown) => {
      this.loading.set(false);
      this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo cargar el listado.');
    };

    if (entidad === 'clientes') {
      this.registros.listarClientes(filter, this.pagina(), this.tamanio()).subscribe({ next: done, error: fail });
      return;
    }
    if (entidad === 'funcionarios') {
      this.registros.listarFuncionarios(filter, this.pagina(), this.tamanio()).subscribe({ next: done, error: fail });
      return;
    }
    if (entidad === 'propietarios') {
      this.registros.listarPropietarios(filter, this.pagina(), this.tamanio()).subscribe({ next: done, error: fail });
      return;
    }
    if (entidad === 'proveedores') {
      this.registros.listarProveedores(filter, this.pagina(), this.tamanio()).subscribe({ next: done, error: fail });
      return;
    }
    this.registros.listarUsuarios(filter, this.pagina(), this.tamanio()).subscribe({ next: done, error: fail });
  }

  private toRows(entidad: Entidad, items: unknown[]): Row[] {
    if (entidad === 'clientes') {
      return (items as Cliente[]).map((item) => ({
        id: item.id_cliente,
        title: nombrePersona(item.persona),
        meta: item.persona.documento,
        tag: item.estado === false ? 'Inactivo' : item.esInquilino ? 'Inquilino' : item.tipoCliente ?? undefined,
      }));
    }
    if (entidad === 'funcionarios') {
      return (items as Funcionario[]).map((item) => ({
        id: item.id_funcionario,
        title: nombrePersona(item.persona),
        meta: `${item.persona.documento} · ${item.tipoContrato === 'DIARISTA' ? 'Diarista' : 'Contratado'} · ${item.sector || 'Sin sector'}`,
        tag: item.usuario?.username ? `Usuario ${item.usuario.username}` : 'Sin usuario',
      }));
    }
    if (entidad === 'propietarios') {
      return (items as Propietario[]).map((item) => ({
        id: item.id_propietario,
        title: nombrePersona(item.persona),
        meta: item.persona.documento,
        tag: item.usuario?.username ? `Usuario ${item.usuario.username}` : 'Sin usuario',
      }));
    }
    if (entidad === 'proveedores') {
      return (items as Proveedor[]).map((item) => ({
        id: item.id_proveedor,
        title: item.nombre_completo || item.razon_social || item.nombre || 'Proveedor',
        meta: item.ruc,
        tag: item.activo === false ? 'Inactivo' : item.tipo_persona,
      }));
    }
    return (items as Usuario[]).map((item) => ({
      id: item.id,
      title: item.username,
      meta: item.funcionario
        ? `Funcionario · ${nombrePersona(item.funcionario.persona)}`
        : `Propietario · ${nombrePersona(item.propietario?.persona)}`,
      tag: item.activo === false ? 'Inactivo' : 'Activo',
    }));
  }
}
