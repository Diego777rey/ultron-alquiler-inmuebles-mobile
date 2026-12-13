import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { GraphqlRequestError } from '../../shared/services/graphql.service';
import { Cliente } from '../registros/registros.models';
import { Inmueble, ParteAlquiler, Periodicidad, formatoMonto, nombreCliente } from './inmuebles.models';
import { InmueblesService } from './inmuebles.service';

@Component({
  selector: 'app-alquiler-form-page',
  imports: [RouterLink, ReactiveFormsModule],
  template: `
    <section>
      <header class="page-header">
        <a class="back-link" [routerLink]="['/inmuebles', id]" aria-label="Volver al inmueble">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path fill="currentColor" d="M15.4 5.4 8.8 12l6.6 6.6-1.4 1.4L6 12l8-8z" />
          </svg>
        </a>
        <h1>Alquilar</h1>
      </header>

      @if (loading()) {
        <p class="state-card glass-panel">Cargando…</p>
      } @else if (error() && !item()) {
        <div class="state-card glass-panel">
          <p class="error-banner" role="alert">{{ error() }}</p>
        </div>
      } @else if (item(); as inmueble) {
        <article class="form-card glass-panel">
          <div>
            <span class="field-label">Inmueble</span>
            <strong>{{ inmueble.nombre }}</strong>
          </div>
          <div>
            <span class="field-label">Partes libres</span>
            <strong>{{ partesDisponibles().length }}</strong>
          </div>
        </article>

        @if (partesDisponibles().length === 0) {
          <p class="state-card glass-panel" style="margin-top: 0.8rem">Este inmueble no tiene partes libres para alquilar.</p>
        } @else {
          <form class="form-card glass-panel" style="margin-top: 0.8rem" [formGroup]="form" (ngSubmit)="alquilar()">
            @if (error()) {
              <div class="error-banner" role="alert">{{ error() }}</div>
            }

            <div>
              <label class="field-label" for="parte">Parte a alquilar</label>
              <div class="glass-field">
                <select id="parte" formControlName="parte">
                  @for (parte of partesDisponibles(); track parte) {
                    <option [value]="parte">{{ etiquetaParte(parte) }} · {{ tarifa(parte) }}</option>
                  }
                </select>
              </div>
            </div>

            <div>
              <label class="field-label" for="idCliente">Cliente que alquila</label>
              <div class="glass-field">
                <select id="idCliente" formControlName="idCliente">
                  <option value="">Elegí un cliente</option>
                  @for (cliente of clientes(); track cliente.id_cliente) {
                    <option [value]="cliente.id_cliente">{{ nombreCliente(cliente) }}</option>
                  }
                </select>
              </div>
            </div>

            <div>
              <label class="field-label" for="fechaInicio">Fecha de inicio</label>
              <div class="glass-field">
                <input id="fechaInicio" type="date" formControlName="fechaInicio" />
              </div>
            </div>

            <div>
              <label class="field-label" for="periodicidad">Periodicidad</label>
              <div class="glass-field">
                <select id="periodicidad" formControlName="periodicidad">
                  <option value="MENSUAL">Mensual</option>
                  <option value="SEMESTRAL">Semestral</option>
                  <option value="ANUAL">Anual</option>
                </select>
              </div>
            </div>

            @if (form.controls.parte.value === 'CASA') {
              <div>
                <span class="field-label">Inquilinos de la casa</span>
                <p class="lookup-hint">La casa necesita más de un inquilino. El cliente que alquila ya cuenta.</p>
                <div class="glass-field">
                  <select id="idInquilinoExtra" [value]="extraSeleccionado()" (change)="elegirExtra($event)">
                    <option value="">Agregar otro inquilino</option>
                    @for (cliente of clientesDisponibles(); track cliente.id_cliente) {
                      <option [value]="cliente.id_cliente">{{ nombreCliente(cliente) }}</option>
                    }
                  </select>
                </div>
              </div>
            }

            <button type="submit" class="btn-cta" [disabled]="saving()">
              {{ saving() ? 'Registrando…' : 'Confirmar alquiler' }}
            </button>

            @if (form.controls.parte.value === 'CASA' && inquilinosExtra().length > 0) {
              <div class="record-list">
                @for (cliente of inquilinosExtra(); track cliente.id_cliente) {
                  <article class="record-card glass-panel">
                    <strong>{{ nombreCliente(cliente) }}</strong>
                    <button type="button" class="btn-ghost" (click)="quitarExtra(cliente.id_cliente)">Quitar</button>
                  </article>
                }
              </div>
            }
          </form>
        }
      }
    </section>
  `,
})
export class AlquilerFormPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly inmuebles = inject(InmueblesService);

  readonly id = this.route.snapshot.paramMap.get('id') ?? '';
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly item = signal<Inmueble | null>(null);
  readonly clientes = signal<Cliente[]>([]);
  readonly inquilinosExtra = signal<Cliente[]>([]);
  readonly extraSeleccionado = signal('');
  readonly idTitular = signal('');

  readonly form = this.fb.group({
    parte: this.fb.control<ParteAlquiler>('CASA'),
    idCliente: ['', Validators.required],
    fechaInicio: ['', Validators.required],
    periodicidad: this.fb.control<Periodicidad>('MENSUAL'),
  });

  readonly partesDisponibles = computed(() => {
    const inmueble = this.item();
    if (!inmueble) return [] as ParteAlquiler[];
    const partes: ParteAlquiler[] = [];
    if (inmueble.tieneCasa && !inmueble.casaAlquilada) partes.push('CASA');
    if (inmueble.categoriaPastura && !inmueble.pasturaAlquilada) partes.push('PASTURA');
    if (
      inmueble.tipo === 'LOTE' &&
      !inmueble.mecanizadaAlquilada &&
      (inmueble.categoriaMecanizada || (inmueble.hectareasMecanizada ?? 0) > 0)
    ) {
      partes.push('MECANIZADA');
    }
    return partes;
  });

  readonly clientesDisponibles = computed(() => {
    const usados = new Set(this.inquilinosExtra().map((cliente) => cliente.id_cliente));
    const titular = this.idTitular();
    return this.clientes().filter((cliente) => cliente.id_cliente !== titular && !usados.has(cliente.id_cliente));
  });

  constructor() {
    const hoy = new Date();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    this.form.controls.fechaInicio.setValue(`${hoy.getFullYear()}-${mes}-${dia}`);
    this.inmuebles.listarClientes().subscribe({ next: (items) => this.clientes.set(items) });
    this.form.controls.idCliente.valueChanges.subscribe((id) => {
      this.idTitular.set(id);
      this.limpiarTitular();
    });
    this.inmuebles.buscarInmueble(this.id).subscribe({
      next: (item) => {
        this.item.set(item);
        this.loading.set(false);
        const disponibles = this.partesDisponibles();
        if (disponibles.length > 0) {
          this.form.controls.parte.setValue(disponibles[0]);
        }
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo cargar el inmueble.');
      },
    });
  }

  nombreCliente(cliente: Cliente | null | undefined): string {
    return nombreCliente(cliente);
  }

  etiquetaParte(parte: string): string {
    if (parte === 'PASTURA') return 'Pastura';
    if (parte === 'MECANIZADA') return 'Mecanizada';
    return 'Casa';
  }

  tarifa(parte: ParteAlquiler): string {
    const inmueble = this.item();
    if (!inmueble) return '';
    if (parte === 'PASTURA') return formatoMonto(inmueble.precioPastura);
    if (parte === 'MECANIZADA') return formatoMonto(inmueble.precioMecanizada);
    return formatoMonto(inmueble.precioCasa);
  }

  elegirExtra(event: Event): void {
    const id = (event.target as HTMLSelectElement).value;
    this.extraSeleccionado.set('');
    if (!id) return;
    const cliente = this.clientes().find((item) => item.id_cliente === id);
    if (!cliente) return;
    this.inquilinosExtra.update((actual) => [...actual, cliente]);
  }

  quitarExtra(id: string): void {
    this.inquilinosExtra.update((actual) => actual.filter((cliente) => cliente.id_cliente !== id));
  }

  alquilar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    if (raw.parte === 'CASA' && this.inquilinosExtra().length === 0) {
      this.error.set('Una casa debe tener más de un inquilino.');
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    this.inmuebles
      .registrarAlquiler({
        idInmueble: this.id,
        parte: raw.parte,
        idCliente: raw.idCliente,
        fechaInicio: raw.fechaInicio,
        periodicidad: raw.periodicidad,
        idsInquilinos: raw.parte === 'CASA' ? this.inquilinosExtra().map((cliente) => cliente.id_cliente) : [],
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          void this.router.navigate(['/inmuebles', this.id]);
        },
        error: (err: unknown) => {
          this.saving.set(false);
          this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo alquilar.');
        },
      });
  }

  private limpiarTitular(): void {
    const titular = this.idTitular();
    this.inquilinosExtra.update((actual) => actual.filter((cliente) => cliente.id_cliente !== titular));
  }
}
