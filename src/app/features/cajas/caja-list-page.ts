import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GraphqlRequestError } from '../../shared/services/graphql.service';
import { DEFAULT_PAGE_SIZE, ListPager, PageSize } from '../../shared/components/list-pager';
import { formatoMonto } from '../inmuebles/inmuebles.models';
import { Caja } from './cajas.models';
import { CajasService } from './cajas.service';

@Component({
  selector: 'app-caja-list-page',
  imports: [RouterLink, ListPager],
  template: `
    <section>
      <header class="page-header">
        <a class="back-link" routerLink="/home" aria-label="Volver al inicio">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path fill="currentColor" d="M15.4 5.4 8.8 12l6.6 6.6-1.4 1.4L6 12l8-8z" />
          </svg>
        </a>
        <h1>Cajas</h1>
      </header>

      <div class="toolbar">
        <a class="btn-cta" routerLink="/cajas/nuevo">Nueva caja</a>
      </div>

      @if (loading()) {
        <p class="state-card glass-panel">Cargando…</p>
      } @else if (error()) {
        <div class="state-card glass-panel">
          <p>{{ error() }}</p>
          <button type="button" class="btn-cta" (click)="reload()">Reintentar</button>
        </div>
      } @else if (rows().length === 0) {
        <p class="state-card glass-panel">Todavía no hay cajas. Creá una para cobrar y mover efectivo.</p>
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
          @for (row of rows(); track row.id_caja) {
            <article class="record-card glass-panel caja-card">
              <a class="caja-card-link" [routerLink]="['/cajas', row.id_caja]">
                <strong>{{ row.nombre }}</strong>
                <span class="record-meta">Saldo {{ dinero(row.saldo) }}</span>
                <span class="record-tag">{{ row.estado === false ? 'Inactiva' : 'Activa' }}</span>
              </a>
              <a
                class="caja-edit"
                [routerLink]="['/cajas', row.id_caja, 'editar']"
                [attr.aria-label]="'Editar ' + row.nombre"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"
                  />
                </svg>
              </a>
            </article>
          }
        </div>
      }
    </section>
  `,
  styles: `
    .caja-card {
      position: relative;
      padding-right: 3.4rem;
    }

    .caja-card-link {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      color: inherit;
      text-decoration: none;
    }

    .caja-edit {
      position: absolute;
      top: 0.85rem;
      right: 0.85rem;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 2.2rem;
      height: 2.2rem;
      border-radius: 50%;
      color: var(--text-primary);
      background: rgba(255, 255, 255, 0.1);
      border: 1px solid var(--glass-border-soft);
    }
  `,
})
export class CajaListPage {
  private readonly cajas = inject(CajasService);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly rows = signal<Caja[]>([]);
  readonly pagina = signal(0);
  readonly tamanio = signal<PageSize>(DEFAULT_PAGE_SIZE);
  readonly totalPaginas = signal(1);
  readonly ultima = signal(true);

  constructor() {
    this.reload();
  }

  dinero(value: number | null | undefined): string {
    return formatoMonto(value);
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
    this.cajas.listarPaginado(this.pagina(), this.tamanio()).subscribe({
      next: (page) => {
        this.rows.set(page.content);
        this.totalPaginas.set(Math.max(page.pageInfo.totalPages, 1));
        this.ultima.set(page.pageInfo.last || page.content.length === 0);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo cargar el listado.');
      },
    });
  }
}
