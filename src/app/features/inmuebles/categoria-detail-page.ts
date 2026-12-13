import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { GraphqlRequestError } from '../../shared/services/graphql.service';
import { InmueblesService } from './inmuebles.service';

@Component({
  selector: 'app-categoria-detail-page',
  imports: [RouterLink],
  template: `
    <section>
      <header class="page-header">
        <a class="back-link" routerLink="/categorias" aria-label="Volver al listado">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path fill="currentColor" d="M15.4 5.4 8.8 12l6.6 6.6-1.4 1.4L6 12l8-8z" />
          </svg>
        </a>
        <h1>{{ title() }}</h1>
      </header>

      @if (loading()) {
        <p class="state-card glass-panel">Cargando…</p>
      } @else if (error()) {
        <div class="state-card glass-panel">
          <p class="error-banner" role="alert">{{ error() }}</p>
        </div>
      } @else {
        <article class="form-card glass-panel">
          @for (line of lines(); track line.label) {
            <div>
              <span class="field-label">{{ line.label }}</span>
              <strong>{{ line.value }}</strong>
            </div>
          }
        </article>
        <div class="detail-actions">
          <a class="btn-cta" [routerLink]="['/categorias', id, 'editar']">Editar</a>
          <button type="button" class="btn-danger" (click)="remove()" [disabled]="saving()">Eliminar</button>
        </div>
      }
    </section>
  `,
})
export class CategoriaDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly inmuebles = inject(InmueblesService);

  readonly id = this.route.snapshot.paramMap.get('id') ?? '';
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly title = signal('Categoría');
  readonly lines = signal<{ label: string; value: string }[]>([]);

  constructor() {
    this.inmuebles.buscarCategoria(this.id).subscribe({
      next: (item) => {
        this.loading.set(false);
        if (!item) {
          this.error.set('Categoría no encontrada.');
          return;
        }
        this.title.set(item.nombre);
        this.lines.set([
          { label: 'Tipo', value: item.tipo },
          { label: 'Estado', value: item.estado === false ? 'Inactiva' : 'Activa' },
        ]);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo cargar el detalle.');
      },
    });
  }

  remove(): void {
    if (!window.confirm('¿Eliminar esta categoría?')) {
      return;
    }
    this.saving.set(true);
    this.inmuebles.eliminarCategoria(this.id).subscribe({
      next: () => {
        this.saving.set(false);
        void this.router.navigate(['/categorias']);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo eliminar.');
      },
    });
  }
}
