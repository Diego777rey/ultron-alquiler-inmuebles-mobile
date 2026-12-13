import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { GraphqlRequestError } from '../../shared/services/graphql.service';
import { Categoria } from './inmuebles.models';
import { InmueblesService } from './inmuebles.service';
import { DEFAULT_PAGE_SIZE, ListPager, PageSize } from '../../shared/components/list-pager';

@Component({
  selector: 'app-categoria-list-page',
  imports: [RouterLink, FormsModule, ListPager],
  template: `
    <section>
      <header class="page-header">
        <a class="back-link" routerLink="/home" aria-label="Volver al inicio">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path fill="currentColor" d="M15.4 5.4 8.8 12l6.6 6.6-1.4 1.4L6 12l8-8z" />
          </svg>
        </a>
        <h1>Categorías</h1>
      </header>

      <div class="toolbar">
        <label class="glass-field">
          <input
            type="search"
            [ngModel]="filter()"
            (ngModelChange)="onFilter($event)"
            placeholder="Buscar"
            aria-label="Buscar categorías"
          />
        </label>
        <a class="btn-cta" routerLink="/categorias/nuevo">Nueva</a>
      </div>

      @if (loading()) {
        <p class="state-card glass-panel">Cargando…</p>
      } @else if (error()) {
        <div class="state-card glass-panel">
          <p>{{ error() }}</p>
          <button type="button" class="btn-cta" (click)="reload()">Reintentar</button>
        </div>
      } @else if (rows().length === 0) {
        <p class="state-card glass-panel">Todavía no hay categorías de casa, pastura, bosque o mecanizada.</p>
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
          @for (row of rows(); track row.id_categoria) {
            <a class="record-card glass-panel" [routerLink]="['/categorias', row.id_categoria]">
              <strong>{{ row.nombre }}</strong>
              <span class="record-meta">{{ etiquetaTipo(row.tipo) }}</span>
              <span class="record-tag">{{ row.estado === false ? 'Inactiva' : 'Activa' }}</span>
            </a>
          }
        </div>
      }
    </section>
  `,
})
export class CategoriaListPage {
  private readonly inmuebles = inject(InmueblesService);

  readonly filter = signal('');
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly rows = signal<Categoria[]>([]);
  readonly pagina = signal(0);
  readonly tamanio = signal<PageSize>(DEFAULT_PAGE_SIZE);
  readonly totalPaginas = signal(1);
  readonly ultima = signal(true);

  constructor() {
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

  etiquetaTipo(tipo: string): string {
    if (tipo === 'PASTURA') return 'Pastura';
    if (tipo === 'BOSQUE') return 'Bosque';
    if (tipo === 'MECANIZADA') return 'Mecanizada';
    return 'Casa';
  }

  reload(): void {
    this.loading.set(true);
    this.error.set(null);
    this.inmuebles.listarCategoriasPaginado(this.filter().trim(), this.pagina(), this.tamanio()).subscribe({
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
