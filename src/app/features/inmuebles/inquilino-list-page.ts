import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GraphqlRequestError } from '../../shared/services/graphql.service';
import { Inquilino, nombreCliente } from './inmuebles.models';
import { InmueblesService } from './inmuebles.service';

@Component({
  selector: 'app-inquilino-list-page',
  imports: [RouterLink],
  template: `
    <section>
      <header class="page-header">
        <a class="back-link" routerLink="/home" aria-label="Volver al inicio">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path fill="currentColor" d="M15.4 5.4 8.8 12l6.6 6.6-1.4 1.4L6 12l8-8z" />
          </svg>
        </a>
        <h1>Inquilinos</h1>
      </header>

      <div class="toolbar">
        <a class="btn-cta" routerLink="/inquilinos/nuevo">Asignar inquilino</a>
      </div>

      @if (loading()) {
        <p class="state-card glass-panel">Cargando…</p>
      } @else if (error()) {
        <div class="state-card glass-panel">
          <p>{{ error() }}</p>
          <button type="button" class="btn-cta" (click)="reload()">Reintentar</button>
        </div>
      } @else if (rows().length === 0) {
        <p class="state-card glass-panel">Todavía no hay inquilinos asignados.</p>
      } @else {
        <div class="record-list">
          @for (row of rows(); track row.id_inquilino) {
            <article class="record-card glass-panel">
              <strong>{{ nombre(row) }}</strong>
              <span class="record-meta">{{ row.inmuebleNombre || 'Casa' }} · {{ row.cliente.persona.documento }}</span>
              <button type="button" class="btn-ghost" (click)="quitar(row.id_inquilino)">Quitar</button>
            </article>
          }
        </div>
      }
    </section>
  `,
})
export class InquilinoListPage {
  private readonly inmuebles = inject(InmueblesService);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly rows = signal<Inquilino[]>([]);

  constructor() {
    this.reload();
  }

  nombre(row: Inquilino): string {
    return nombreCliente(row.cliente);
  }

  quitar(id: string): void {
    this.inmuebles.eliminarInquilino(id).subscribe({
      next: () => this.reload(),
      error: (err: unknown) => {
        this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo quitar el inquilino.');
      },
    });
  }

  reload(): void {
    this.loading.set(true);
    this.error.set(null);
    this.inmuebles.listarInquilinos().subscribe({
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
