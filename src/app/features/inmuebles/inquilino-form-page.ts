import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { GraphqlRequestError } from '../../shared/services/graphql.service';
import { Cliente } from '../registros/registros.models';
import { Alquiler, nombreCliente } from './inmuebles.models';
import { InmueblesService } from './inmuebles.service';

@Component({
  selector: 'app-inquilino-form-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section>
      <header class="page-header">
        <a class="back-link" routerLink="/inquilinos" aria-label="Volver">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path fill="currentColor" d="M15.4 5.4 8.8 12l6.6 6.6-1.4 1.4L6 12l8-8z" />
          </svg>
        </a>
        <h1>Asignar inquilino</h1>
      </header>

      <form class="form-card glass-panel" [formGroup]="form" (ngSubmit)="save()">
        @if (error()) {
          <div class="error-banner" role="alert">{{ error() }}</div>
        }

        <div>
          <label class="field-label" for="idAlquiler">Casa alquilada</label>
          <div class="glass-field">
            <select id="idAlquiler" formControlName="idAlquiler">
              <option value="">Elegí una casa</option>
              @for (alquiler of casas(); track alquiler.id_alquiler) {
                <option [value]="alquiler.id_alquiler">
                  {{ alquiler.inmuebleNombre }} · {{ nombreCliente(alquiler.cliente) }}
                </option>
              }
            </select>
          </div>
        </div>

        <div>
          <label class="field-label" for="idCliente">Cliente inquilino</label>
          <div class="glass-field">
            <select id="idCliente" formControlName="idCliente">
              <option value="">Elegí un cliente</option>
              @for (cliente of clientes(); track cliente.id_cliente) {
                <option [value]="cliente.id_cliente">{{ nombreCliente(cliente) }}</option>
              }
            </select>
          </div>
        </div>

        <button type="submit" class="btn-cta" [disabled]="saving()">
          {{ saving() ? 'Guardando…' : 'Asignar' }}
        </button>
      </form>
    </section>
  `,
})
export class InquilinoFormPage {
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly inmuebles = inject(InmueblesService);

  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly clientes = signal<Cliente[]>([]);
  readonly casas = signal<Alquiler[]>([]);

  readonly form = this.fb.group({
    idAlquiler: ['', Validators.required],
    idCliente: ['', Validators.required],
  });

  constructor() {
    this.inmuebles.listarClientes().subscribe({ next: (items) => this.clientes.set(items) });
    this.inmuebles.listarAlquileresActivos().subscribe({
      next: (items) => this.casas.set(items.filter((item) => item.parte === 'CASA')),
    });
  }

  nombreCliente(cliente: Cliente): string {
    return nombreCliente(cliente);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    this.saving.set(true);
    this.error.set(null);
    this.inmuebles.registrarInquilino(raw.idAlquiler, raw.idCliente).subscribe({
      next: () => {
        this.saving.set(false);
        void this.router.navigate(['/inquilinos']);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo asignar.');
      },
    });
  }
}
