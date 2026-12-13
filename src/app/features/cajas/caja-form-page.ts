import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { UppercaseDirective } from '../../shared/directives/uppercase.directive';
import { GraphqlRequestError } from '../../shared/services/graphql.service';
import { CajasService } from './cajas.service';

@Component({
  selector: 'app-caja-form-page',
  imports: [ReactiveFormsModule, RouterLink, UppercaseDirective],
  template: `
    <section>
      <header class="page-header">
        <a class="back-link" [routerLink]="id ? ['/cajas', id] : '/cajas'" aria-label="Volver">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path fill="currentColor" d="M15.4 5.4 8.8 12l6.6 6.6-1.4 1.4L6 12l8-8z" />
          </svg>
        </a>
        <h1>{{ id ? 'Editar caja' : 'Registrar caja' }}</h1>
      </header>

      <form class="form-card glass-panel" [formGroup]="form" (ngSubmit)="save()">
        @if (error()) {
          <div class="error-banner" role="alert">{{ error() }}</div>
        }

        <div>
          <label class="field-label" for="nombre">Nombre</label>
          <div class="glass-field" [class.is-invalid]="form.controls.nombre.invalid && form.controls.nombre.touched">
            <input id="nombre" formControlName="nombre" appUppercase placeholder="CAJA PRINCIPAL" />
          </div>
        </div>

        <label class="check-row">
          <input type="checkbox" formControlName="estado" />
          Activa
        </label>

        <button type="submit" class="btn-cta" [disabled]="saving()">
          {{ saving() ? 'Guardando…' : id ? 'Guardar cambios' : 'Registrar' }}
        </button>
      </form>
    </section>
  `,
})
export class CajaFormPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly cajas = inject(CajasService);

  readonly id = this.route.snapshot.paramMap.get('id');
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  readonly form = this.fb.group({
    nombre: ['', Validators.required],
    estado: [true],
  });

  constructor() {
    if (this.id) {
      this.cajas.buscar(this.id).subscribe({
        next: (item) => {
          if (!item) {
            this.error.set('No se encontró la caja.');
            return;
          }
          this.form.patchValue({
            nombre: item.nombre,
            estado: item.estado !== false,
          });
        },
        error: (err: unknown) => {
          this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo cargar la caja.');
        },
      });
    }
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    this.cajas.guardar(this.id, this.form.getRawValue()).subscribe({
      next: (saved) => {
        this.saving.set(false);
        void this.router.navigate(['/cajas', saved.id_caja]);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo guardar.');
      },
    });
  }
}
