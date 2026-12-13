import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { GraphqlRequestError } from '../../shared/services/graphql.service';
import { Cliente } from '../registros/registros.models';
import { Deuda, formatoMonto, nombreCliente } from '../inmuebles/inmuebles.models';
import { InmueblesService } from '../inmuebles/inmuebles.service';

@Component({
  selector: 'app-cobros-page',
  imports: [RouterLink, FormsModule],
  template: `
    <section>
      <header class="page-header">
        <a class="back-link" routerLink="/home" aria-label="Volver al inicio">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path fill="currentColor" d="M15.4 5.4 8.8 12l6.6 6.6-1.4 1.4L6 12l8-8z" />
          </svg>
        </a>
        <h1>Cobros</h1>
      </header>

      <div class="form-card glass-panel">
        <label class="field-label" for="cliente">Cliente a cobrar</label>
        <div class="glass-field">
          <select id="cliente" [ngModel]="idCliente()" (ngModelChange)="elegirCliente($event)">
            <option value="">Elegí un cliente</option>
            @for (cliente of clientes(); track cliente.id_cliente) {
              <option [value]="cliente.id_cliente">{{ nombreCliente(cliente) }}</option>
            }
          </select>
        </div>
      </div>

      @if (mensaje()) {
        <p class="state-card glass-panel" style="margin-top: 0.8rem">{{ mensaje() }}</p>
      }
      @if (error()) {
        <div class="error-banner" role="alert" style="margin-top: 0.8rem">{{ error() }}</div>
      }

      @if (idCliente()) {
        @if (loading()) {
          <p class="state-card glass-panel" style="margin-top: 0.8rem">Cargando deudas…</p>
        } @else if (deudas().length === 0) {
          <p class="state-card glass-panel" style="margin-top: 0.8rem">Este cliente no tiene deudas pendientes.</p>
        } @else {
          <div class="record-list" style="margin-top: 0.8rem">
            @for (deuda of deudas(); track deuda.id_deuda) {
              <label class="record-card glass-panel">
                <span class="check-row">
                  <input
                    type="checkbox"
                    [checked]="seleccionadas().has(deuda.id_deuda)"
                    (change)="toggle(deuda.id_deuda)"
                  />
                  <strong>{{ deuda.inmuebleNombre }} · {{ deuda.parte }}</strong>
                </span>
                <span class="record-meta">Tarifa {{ dinero(deuda.tarifa) }} · {{ deuda.periodicidad }}</span>
                <span class="record-meta">Inicio {{ deuda.mesInicio }} · meses pagados {{ deuda.mesesPagados || 0 }}</span>
                <span class="record-meta">Período {{ deuda.periodo }} · {{ dinero(deuda.monto) }}</span>
              </label>
            }
          </div>

          <div class="detail-actions">
            <button type="button" class="btn-cta" (click)="cobrar()" [disabled]="saving() || seleccionadas().size === 0">
              {{ saving() ? 'Cobrando…' : 'Cobrar seleccionadas' }}
            </button>
          </div>
        }
      }
    </section>
  `,
})
export class CobrosPage {
  private readonly inmuebles = inject(InmueblesService);

  readonly clientes = signal<Cliente[]>([]);
  readonly idCliente = signal('');
  readonly deudas = signal<Deuda[]>([]);
  readonly seleccionadas = signal<Set<string>>(new Set());
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly mensaje = signal<string | null>(null);

  readonly totalSeleccionado = computed(() =>
    this.deudas()
      .filter((deuda) => this.seleccionadas().has(deuda.id_deuda))
      .reduce((sum, deuda) => sum + Number(deuda.monto ?? 0), 0),
  );

  constructor() {
    this.inmuebles.listarClientes().subscribe({
      next: (items) => this.clientes.set(items),
      error: (err: unknown) => {
        this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudieron cargar los clientes.');
      },
    });
  }

  nombreCliente(cliente: Cliente): string {
    return nombreCliente(cliente);
  }

  dinero(value: number | null | undefined): string {
    return formatoMonto(value);
  }

  elegirCliente(id: string): void {
    this.idCliente.set(id);
    this.mensaje.set(null);
    this.error.set(null);
    this.seleccionadas.set(new Set());
    if (!id) {
      this.deudas.set([]);
      return;
    }
    this.cargarDeudas(id);
  }

  toggle(id: string): void {
    this.seleccionadas.update((actual) => {
      const next = new Set(actual);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  cobrar(): void {
    const idCliente = this.idCliente();
    const ids = [...this.seleccionadas()];
    if (!idCliente || ids.length === 0) {
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    this.inmuebles.cobrarDeudas(idCliente, ids).subscribe({
      next: (cobro) => {
        this.saving.set(false);
        this.mensaje.set(`Cobro registrado por ${this.dinero(cobro.monto)}.`);
        this.seleccionadas.set(new Set());
        this.cargarDeudas(idCliente);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo registrar el cobro.');
      },
    });
  }

  private cargarDeudas(idCliente: string): void {
    this.loading.set(true);
    this.inmuebles.deudasPendientes(idCliente).subscribe({
      next: (items) => {
        this.deudas.set(items);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudieron cargar las deudas.');
      },
    });
  }
}
