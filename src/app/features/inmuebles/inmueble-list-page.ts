import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { GraphqlRequestError } from '../../shared/services/graphql.service';
import { Inmueble, etiquetaAlquiler } from './inmuebles.models';
import { InmueblesService } from './inmuebles.service';

@Component({
  selector: 'app-inmueble-list-page',
  imports: [RouterLink, FormsModule],
  template: `
    <section>
      <header class="page-header">
        <a class="back-link" routerLink="/home" aria-label="Volver al inicio">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path fill="currentColor" d="M15.4 5.4 8.8 12l6.6 6.6-1.4 1.4L6 12l8-8z" />
          </svg>
        </a>
        <h1>Inmuebles</h1>
      </header>

      <div class="toolbar">
        <label class="glass-field">
          <input
            type="search"
            [ngModel]="filter()"
            (ngModelChange)="onFilter($event)"
            placeholder="Buscar"
            aria-label="Buscar inmuebles"
          />
        </label>
        <a class="btn-cta" routerLink="/inmuebles/nuevo">Nuevo</a>
      </div>

      @if (loading()) {
        <p class="state-card glass-panel">Cargando…</p>
      } @else if (error()) {
        <div class="state-card glass-panel">
          <p>{{ error() }}</p>
          <button type="button" class="btn-cta" (click)="reload()">Reintentar</button>
        </div>
      } @else if (rows().length === 0) {
        <p class="state-card glass-panel">Todavía no hay inmuebles.</p>
      } @else {
        <div class="record-list">
          @for (row of rows(); track row.id_inmueble) {
            <a class="record-card glass-panel" [routerLink]="['/inmuebles', row.id_inmueble]">
              <strong>{{ row.nombre }}</strong>
              <span class="record-meta">{{ row.tipo }} · {{ row.ubicacion || 'Sin ubicación' }}</span>
              <span class="record-tag">{{ etiqueta(row) }}</span>
              @if (row.casaAlquilada) {
                <span class="record-meta">Casa alquilada · {{ row.cantidadInquilinosCasa || 0 }} inquilinos</span>
              }
            </a>
          }
        </div>
      }
    </section>
  `,
})
export class InmuebleListPage {
  private readonly inmuebles = inject(InmueblesService);

  readonly filter = signal('');
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly rows = signal<Inmueble[]>([]);

  constructor() {
    this.reload();
  }

  onFilter(value: string): void {
    this.filter.set(value);
    this.reload();
  }

  etiqueta(item: Inmueble): string {
    return etiquetaAlquiler(item);
  }

  reload(): void {
    this.loading.set(true);
    this.error.set(null);
    this.inmuebles.listarInmuebles(this.filter().trim()).subscribe({
      next: (items) => {
        this.rows.set(items);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo cargar el listado.');
      },
    });
  }
}
