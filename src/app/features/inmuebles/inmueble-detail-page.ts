import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { GraphqlRequestError } from '../../shared/services/graphql.service';
import { Cliente } from '../registros/registros.models';
import {
  Alquiler,
  Inmueble,
  ParteAlquiler,
  Periodicidad,
  formatoMonto,
  nombreCliente,
} from './inmuebles.models';
import { InmueblesService } from './inmuebles.service';

@Component({
  selector: 'app-inmueble-detail-page',
  imports: [RouterLink, ReactiveFormsModule],
  template: `
    <section>
      <header class="page-header">
        <a class="back-link" routerLink="/inmuebles" aria-label="Volver al listado">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path fill="currentColor" d="M15.4 5.4 8.8 12l6.6 6.6-1.4 1.4L6 12l8-8z" />
          </svg>
        </a>
        <h1>{{ item()?.nombre || 'Inmueble' }}</h1>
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
            <span class="field-label">Estado de alquiler</span>
            <strong>{{ inmueble.alquilado ? 'Alquilado' : 'Sin alquilar' }}</strong>
          </div>
          <div>
            <span class="field-label">Tipo</span>
            <strong>{{ inmueble.tipo }}</strong>
          </div>
          <div>
            <span class="field-label">Ubicación</span>
            <strong>{{ inmueble.ubicacion || '—' }}</strong>
          </div>
          @if (inmueble.tieneCasa) {
            <div>
              <span class="field-label">Casa</span>
              <strong>{{ inmueble.categoriaCasa?.nombre || '—' }} · {{ dinero(inmueble.precioCasa) }}</strong>
            </div>
            @if (inmueble.casaAlquilada) {
              <div>
                <span class="field-label">Inquilinos de la casa</span>
                <strong>{{ inmueble.cantidadInquilinosCasa || 0 }}</strong>
              </div>
            }
          }
          @if (inmueble.tipo === 'LOTE') {
            <div>
              <span class="field-label">Hectáreas</span>
              <strong>{{ inmueble.hectareasTotales || 0 }} totales · {{ inmueble.hectareasMecanizada || 0 }} mecanizadas</strong>
            </div>
            @if (inmueble.categoriaMecanizada || (inmueble.hectareasMecanizada ?? 0) > 0) {
              <div>
                <span class="field-label">Mecanizada</span>
                <strong>{{ inmueble.categoriaMecanizada?.nombre || 'Sin categoría' }} · {{ dinero(inmueble.precioMecanizada) }}</strong>
              </div>
            }
          }
          @if (inmueble.categoriaPastura) {
            <div>
              <span class="field-label">Pastura</span>
              <strong>{{ inmueble.categoriaPastura.nombre }} · {{ dinero(inmueble.precioPastura) }}</strong>
            </div>
          }
          @if (inmueble.categoriaBosque) {
            <div>
              <span class="field-label">Bosque</span>
              <strong>{{ inmueble.categoriaBosque.nombre }} · {{ inmueble.hectareasBosque || 0 }} ha</strong>
            </div>
          }
        </article>

        @if (error()) {
          <div class="error-banner" role="alert" style="margin-top: 0.8rem">{{ error() }}</div>
        }
        @if (mensaje()) {
          <p class="state-card glass-panel" style="margin-top: 0.8rem">{{ mensaje() }}</p>
        }

        <h2 class="section-title">Partes alquiladas</h2>
        @if ((inmueble.alquileres?.length ?? 0) === 0) {
          <p class="state-card glass-panel">Todavía no hay alquileres.</p>
        } @else {
          <div class="record-list">
            @for (alquiler of inmueble.alquileres ?? []; track alquiler.id_alquiler) {
              <article class="record-card glass-panel">
                <strong>{{ etiquetaParte(alquiler.parte) }} · {{ alquiler.estado }}</strong>
                <span class="record-meta">{{ nombreCliente(alquiler.cliente) }} · {{ alquiler.periodicidad }}</span>
                <span class="record-meta">Tarifa {{ dinero(alquiler.precio) }} · inicio {{ alquiler.fechaInicio }}</span>
                @if (alquiler.parte === 'CASA') {
                  <span class="record-meta">{{ alquiler.cantidadInquilinos || 0 }} inquilinos</span>
                }
                @if (alquiler.estado === 'ACTIVO') {
                  <button type="button" class="btn-ghost" (click)="finalizar(alquiler.id_alquiler)">Finalizar alquiler</button>
                }
              </article>
            }
          </div>
        }

        @if (partesDisponibles().length > 0) {
          <h2 class="section-title">Alquilar una parte</h2>
          <form class="form-card glass-panel" [formGroup]="alquilerForm" (ngSubmit)="alquilar()">
            <div>
              <label class="field-label" for="parte">Parte</label>
              <div class="glass-field">
                <select id="parte" formControlName="parte">
                  @for (parte of partesDisponibles(); track parte) {
                    <option [value]="parte">{{ etiquetaParte(parte) }}</option>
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
              <label class="field-label" for="fechaInicio">Mes de inicio</label>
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
            @if (alquilerForm.controls.parte.value === 'CASA') {
              <div>
                <label class="field-label" for="idInquilinoExtra">Otro inquilino (opcional)</label>
                <div class="glass-field">
                  <select id="idInquilinoExtra" formControlName="idInquilinoExtra">
                    <option value="">Sin inquilino adicional</option>
                    @for (cliente of clientes(); track cliente.id_cliente) {
                      <option [value]="cliente.id_cliente">{{ nombreCliente(cliente) }}</option>
                    }
                  </select>
                </div>
              </div>
            }
            <button type="submit" class="btn-cta" [disabled]="saving()">Alquilar</button>
          </form>
        }

        @if (casaActiva(); as casa) {
          <h2 class="section-title">Asignar inquilino a la casa</h2>
          <form class="form-card glass-panel" [formGroup]="inquilinoForm" (ngSubmit)="asignarInquilino(casa.id_alquiler)">
            <div>
              <label class="field-label" for="idInquilino">Cliente</label>
              <div class="glass-field">
                <select id="idInquilino" formControlName="idCliente">
                  <option value="">Elegí un cliente</option>
                  @for (cliente of clientes(); track cliente.id_cliente) {
                    <option [value]="cliente.id_cliente">{{ nombreCliente(cliente) }}</option>
                  }
                </select>
              </div>
            </div>
            <button type="submit" class="btn-cta" [disabled]="saving()">Asignar inquilino</button>
          </form>
        }

        <div class="detail-actions">
          <a class="btn-cta" [routerLink]="['/inmuebles', id, 'editar']">Editar</a>
          <button type="button" class="btn-danger" (click)="remove()" [disabled]="saving()">Eliminar</button>
        </div>
      }
    </section>
  `,
  styles: `
    .section-title {
      margin: 1rem 0 0.6rem;
      font-family: var(--font-display);
      font-size: 1.05rem;
    }
  `,
})
export class InmuebleDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly inmuebles = inject(InmueblesService);

  readonly id = this.route.snapshot.paramMap.get('id') ?? '';
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly mensaje = signal<string | null>(null);
  readonly item = signal<Inmueble | null>(null);
  readonly clientes = signal<Cliente[]>([]);

  readonly alquilerForm = this.fb.group({
    parte: this.fb.control<ParteAlquiler>('CASA'),
    idCliente: ['', Validators.required],
    fechaInicio: ['', Validators.required],
    periodicidad: this.fb.control<Periodicidad>('MENSUAL'),
    idInquilinoExtra: [''],
  });

  readonly inquilinoForm = this.fb.group({
    idCliente: ['', Validators.required],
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

  readonly casaActiva = computed(() =>
    (this.item()?.alquileres ?? []).find((alquiler) => alquiler.parte === 'CASA' && alquiler.estado === 'ACTIVO') ?? null,
  );

  constructor() {
    this.inmuebles.listarClientes().subscribe({ next: (items) => this.clientes.set(items) });
    const hoy = new Date();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    this.alquilerForm.controls.fechaInicio.setValue(`${hoy.getFullYear()}-${mes}-${dia}`);
    this.reload();
  }

  dinero(value: number | null | undefined): string {
    return formatoMonto(value);
  }

  nombreCliente(cliente: Cliente | null | undefined): string {
    return nombreCliente(cliente);
  }

  etiquetaParte(parte: string): string {
    if (parte === 'PASTURA') return 'Pastura';
    if (parte === 'MECANIZADA') return 'Mecanizada';
    return 'Casa';
  }

  alquilar(): void {
    if (this.alquilerForm.invalid) {
      this.alquilerForm.markAllAsTouched();
      return;
    }
    const raw = this.alquilerForm.getRawValue();
    const idsInquilinos = raw.idInquilinoExtra ? [raw.idInquilinoExtra] : [];
    this.saving.set(true);
    this.error.set(null);
    this.mensaje.set(null);
    this.inmuebles
      .registrarAlquiler({
        idInmueble: this.id,
        parte: raw.parte,
        idCliente: raw.idCliente,
        fechaInicio: raw.fechaInicio,
        periodicidad: raw.periodicidad,
        idsInquilinos,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.mensaje.set('Alquiler registrado.');
          this.reload();
        },
        error: (err: unknown) => {
          this.saving.set(false);
          this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo alquilar.');
        },
      });
  }

  asignarInquilino(idAlquiler: string): void {
    if (this.inquilinoForm.invalid) {
      this.inquilinoForm.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    this.inmuebles.registrarInquilino(idAlquiler, this.inquilinoForm.controls.idCliente.value).subscribe({
      next: () => {
        this.saving.set(false);
        this.mensaje.set('Inquilino asignado.');
        this.inquilinoForm.reset({ idCliente: '' });
        this.reload();
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo asignar el inquilino.');
      },
    });
  }

  finalizar(id: string): void {
    this.saving.set(true);
    this.error.set(null);
    this.inmuebles.finalizarAlquiler(id).subscribe({
      next: () => {
        this.saving.set(false);
        this.mensaje.set('Alquiler finalizado.');
        this.reload();
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo finalizar.');
      },
    });
  }

  remove(): void {
    if (!window.confirm('¿Eliminar este inmueble?')) {
      return;
    }
    this.saving.set(true);
    this.inmuebles.eliminarInmueble(this.id).subscribe({
      next: () => {
        this.saving.set(false);
        void this.router.navigate(['/inmuebles']);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo eliminar.');
      },
    });
  }

  private reload(): void {
    this.loading.set(true);
    this.inmuebles.buscarInmueble(this.id).subscribe({
      next: (item) => {
        this.item.set(item);
        this.loading.set(false);
        const disponibles = this.partesDisponibles();
        if (disponibles.length > 0) {
          this.alquilerForm.controls.parte.setValue(disponibles[0]);
        }
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo cargar el detalle.');
      },
    });
  }
}
