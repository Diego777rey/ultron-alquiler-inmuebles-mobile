import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { GraphqlRequestError } from '../../shared/services/graphql.service';
import { formatoMonto } from '../inmuebles/inmuebles.models';
import { DEFAULT_PAGE_SIZE, ListPager, PageSize } from '../../shared/components/list-pager';
import { Caja, MovimientoCaja, esIngreso, etiquetaMovimiento } from './cajas.models';
import { CajasService } from './cajas.service';

type AccionCaja = 'INGRESO' | 'EGRESO' | 'GASTO' | 'TRANSFERENCIA' | null;

@Component({
  selector: 'app-caja-detail-page',
  imports: [RouterLink, ReactiveFormsModule, ListPager],
  template: `
    <section>
      <header class="page-header">
        <a class="back-link" routerLink="/cajas" aria-label="Volver al listado">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path fill="currentColor" d="M15.4 5.4 8.8 12l6.6 6.6-1.4 1.4L6 12l8-8z" />
          </svg>
        </a>
        <h1>{{ caja()?.nombre || 'Caja' }}</h1>
      </header>

      @if (loading()) {
        <p class="state-card glass-panel">Cargando…</p>
      } @else if (error() && !caja()) {
        <div class="state-card glass-panel">
          <p class="error-banner" role="alert">{{ error() }}</p>
        </div>
      } @else if (caja(); as actual) {
        <article class="form-card glass-panel">
          <div>
            <span class="field-label">Saldo</span>
            <strong class="saldo">{{ dinero(actual.saldo) }}</strong>
          </div>
          <div>
            <span class="field-label">Estado</span>
            <strong>{{ actual.estado === false ? 'Inactiva' : 'Activa' }}</strong>
          </div>
        </article>

        @if (mensaje()) {
          <p class="state-card glass-panel" style="margin-top: 0.8rem">{{ mensaje() }}</p>
        }
        @if (error()) {
          <div class="error-banner" role="alert" style="margin-top: 0.8rem">{{ error() }}</div>
        }

        @if (actual.estado !== false) {
          <div class="acciones">
            <button type="button" class="btn-cta" (click)="abrir('INGRESO')">Ingreso</button>
            <button type="button" class="btn-ghost" (click)="abrir('EGRESO')">Egreso</button>
            <button type="button" class="btn-ghost" (click)="abrir('GASTO')">Gasto</button>
            <button type="button" class="btn-ghost" (click)="abrir('TRANSFERENCIA')">Transferir</button>
            <a class="btn-cta" [routerLink]="['/cobros']" [queryParams]="{ caja: id }">Cobrar alquileres</a>
          </div>
        }

        @if (accion() === 'INGRESO' || accion() === 'EGRESO' || accion() === 'GASTO') {
          <form class="form-card glass-panel" style="margin-top: 0.8rem" [formGroup]="movimientoForm" (ngSubmit)="guardarMovimiento()">
            <h2 class="section-title">{{ tituloAccion() }}</h2>
            <div>
              <label class="field-label" for="monto">Monto</label>
              <div class="glass-field">
                <input id="monto" type="number" min="1" step="1" formControlName="monto" />
              </div>
            </div>
            <div>
              <label class="field-label" for="motivo">{{ accion() === 'GASTO' ? 'Motivo' : 'Motivo (opcional)' }}</label>
              <div class="glass-field">
                <input id="motivo" formControlName="motivo" [attr.placeholder]="accion() === 'GASTO' ? 'Ej. limpieza, reparación' : 'Detalle'" />
              </div>
            </div>
            <button type="submit" class="btn-cta" [disabled]="saving()">Registrar</button>
            <button type="button" class="btn-ghost" (click)="cerrar()">Cancelar</button>
          </form>
        }

        @if (accion() === 'TRANSFERENCIA') {
          <form class="form-card glass-panel" style="margin-top: 0.8rem" [formGroup]="transferenciaForm" (ngSubmit)="transferir()">
            <h2 class="section-title">Transferir efectivo</h2>
            <div>
              <label class="field-label" for="idCajaDestino">Caja destino</label>
              <div class="glass-field">
                <select id="idCajaDestino" formControlName="idCajaDestino">
                  <option value="">Elegí una caja</option>
                  @for (otra of destinos(); track otra.id_caja) {
                    <option [value]="otra.id_caja">{{ otra.nombre }} · {{ dinero(otra.saldo) }}</option>
                  }
                </select>
              </div>
            </div>
            <div>
              <label class="field-label" for="montoTransferencia">Monto</label>
              <div class="glass-field">
                <input id="montoTransferencia" type="number" min="1" step="1" formControlName="monto" />
              </div>
            </div>
            <div>
              <label class="field-label" for="motivoTransferencia">Motivo (opcional)</label>
              <div class="glass-field">
                <input id="motivoTransferencia" formControlName="motivo" />
              </div>
            </div>
            <button type="submit" class="btn-cta" [disabled]="saving()">Transferir</button>
            <button type="button" class="btn-ghost" (click)="cerrar()">Cancelar</button>
          </form>
        }

        <div class="detail-actions">
          <a class="btn-cta" [routerLink]="['/cajas', id, 'editar']">Editar</a>
          <button type="button" class="btn-danger" (click)="remove()" [disabled]="saving()">Eliminar</button>
        </div>

        <h2 class="section-title">Historial de movimientos</h2>
        @if (historialLoading()) {
          <p class="state-card glass-panel">Cargando movimientos…</p>
        } @else if (movimientos().length === 0) {
          <p class="state-card glass-panel">Todavía no hay movimientos en esta caja.</p>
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
            @for (movimiento of movimientos(); track movimiento.id_movimiento) {
              <article class="record-card glass-panel">
                <strong>{{ etiqueta(movimiento.tipo) }}</strong>
                <span class="record-meta">{{ movimiento.fecha }}</span>
                <span class="record-meta" [class.ingreso]="esIngreso(movimiento.tipo)">
                  {{ esIngreso(movimiento.tipo) ? '+' : '-' }}{{ dinero(movimiento.monto) }}
                </span>
                <span class="record-meta">Saldo {{ dinero(movimiento.saldoPosterior) }}</span>
                @if (movimiento.cajaContraparteNombre) {
                  <span class="record-meta">Caja {{ movimiento.cajaContraparteNombre }}</span>
                }
                @if (movimiento.motivo) {
                  <span class="record-meta">{{ movimiento.motivo }}</span>
                }
              </article>
            }
          </div>
        }
      }
    </section>
  `,
  styles: `
    .saldo {
      font-size: 1.45rem;
    }

    .section-title {
      margin: 0.9rem 0 0.55rem;
      font-family: var(--font-display);
      font-size: 1.05rem;
    }

    .acciones {
      display: flex;
      flex-direction: column;
      gap: 0.55rem;
      margin-top: 0.8rem;
    }

    .ingreso {
      color: #8ee0b0;
    }
  `,
})
export class CajaDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly cajas = inject(CajasService);

  readonly id = this.route.snapshot.paramMap.get('id') ?? '';
  readonly loading = signal(true);
  readonly historialLoading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly mensaje = signal<string | null>(null);
  readonly caja = signal<Caja | null>(null);
  readonly otras = signal<Caja[]>([]);
  readonly movimientos = signal<MovimientoCaja[]>([]);
  readonly pagina = signal(0);
  readonly tamanio = signal<PageSize>(DEFAULT_PAGE_SIZE);
  readonly totalPaginas = signal(1);
  readonly ultima = signal(true);
  readonly accion = signal<AccionCaja>(null);

  readonly movimientoForm = this.fb.group({
    monto: ['', Validators.required],
    motivo: [''],
  });

  readonly transferenciaForm = this.fb.group({
    idCajaDestino: ['', Validators.required],
    monto: ['', Validators.required],
    motivo: [''],
  });

  readonly destinos = computed(() =>
    this.otras().filter((item) => item.id_caja !== this.id && item.estado !== false),
  );

  constructor() {
    this.reload();
    this.cajas.listarActivas().subscribe({ next: (items) => this.otras.set(items) });
  }

  dinero(value: number | null | undefined): string {
    return formatoMonto(value);
  }

  etiqueta(tipo: string): string {
    return etiquetaMovimiento(tipo);
  }

  esIngreso(tipo: string): boolean {
    return esIngreso(tipo);
  }

  tituloAccion(): string {
    if (this.accion() === 'EGRESO') return 'Egreso manual';
    if (this.accion() === 'GASTO') return 'Gasto';
    return 'Ingreso manual';
  }

  abrir(accion: AccionCaja): void {
    this.accion.set(accion);
    this.error.set(null);
    this.mensaje.set(null);
    this.movimientoForm.reset({ monto: '', motivo: '' });
    this.transferenciaForm.reset({ idCajaDestino: '', monto: '', motivo: '' });
    if (accion === 'TRANSFERENCIA') {
      this.cajas.listarActivas().subscribe({ next: (items) => this.otras.set(items) });
    }
  }

  cerrar(): void {
    this.accion.set(null);
  }

  cambiarPagina(page: number): void {
    if (page < 0 || page >= this.totalPaginas()) {
      return;
    }
    this.pagina.set(page);
    this.cargarHistorial();
  }

  cambiarTamanio(size: PageSize): void {
    this.tamanio.set(size);
    this.pagina.set(0);
    this.cargarHistorial();
  }

  guardarMovimiento(): void {
    const accion = this.accion();
    if (!accion || accion === 'TRANSFERENCIA') {
      return;
    }
    if (this.movimientoForm.invalid) {
      this.movimientoForm.markAllAsTouched();
      return;
    }
    const raw = this.movimientoForm.getRawValue();
    const motivo = raw.motivo.trim();
    if (accion === 'GASTO' && !motivo) {
      this.error.set('El motivo del gasto es obligatorio.');
      return;
    }
    const monto = Number(raw.monto);
    if (!Number.isFinite(monto) || monto <= 0) {
      this.error.set('El monto debe ser mayor a cero.');
      return;
    }
    const input = { idCaja: this.id, monto, motivo: motivo || null };
    const request = accion === 'INGRESO'
      ? this.cajas.ingreso(input)
      : accion === 'EGRESO'
        ? this.cajas.egreso(input)
        : this.cajas.gasto(input);
    this.saving.set(true);
    this.error.set(null);
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.mensaje.set(accion === 'GASTO' ? 'Gasto registrado.' : 'Movimiento registrado.');
        this.cerrar();
        this.pagina.set(0);
        this.reload();
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo registrar el movimiento.');
      },
    });
  }

  transferir(): void {
    if (this.transferenciaForm.invalid) {
      this.transferenciaForm.markAllAsTouched();
      return;
    }
    const raw = this.transferenciaForm.getRawValue();
    const monto = Number(raw.monto);
    if (!Number.isFinite(monto) || monto <= 0) {
      this.error.set('El monto debe ser mayor a cero.');
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    this.cajas
      .transferir({
        idCajaOrigen: this.id,
        idCajaDestino: raw.idCajaDestino,
        monto,
        motivo: raw.motivo.trim() || null,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.mensaje.set('Transferencia registrada.');
          this.cerrar();
          this.pagina.set(0);
          this.reload();
          this.cajas.listarActivas().subscribe({ next: (items) => this.otras.set(items) });
        },
        error: (err: unknown) => {
          this.saving.set(false);
          this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo transferir.');
        },
      });
  }

  remove(): void {
    if (!window.confirm('¿Eliminar esta caja?')) {
      return;
    }
    this.saving.set(true);
    this.cajas.eliminar(this.id).subscribe({
      next: () => {
        this.saving.set(false);
        void this.router.navigate(['/cajas']);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo eliminar.');
      },
    });
  }

  private reload(): void {
    this.loading.set(true);
    this.cajas.buscar(this.id).subscribe({
      next: (item) => {
        this.caja.set(item);
        this.loading.set(false);
        if (!item) {
          this.error.set('Caja no encontrada.');
          return;
        }
        this.cargarHistorial();
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo cargar la caja.');
      },
    });
  }

  private cargarHistorial(): void {
    this.historialLoading.set(true);
    this.cajas.historial(this.id, this.pagina(), this.tamanio()).subscribe({
      next: (page) => {
        this.movimientos.set(page.content);
        this.totalPaginas.set(Math.max(page.pageInfo.totalPages, 1));
        this.ultima.set(page.pageInfo.last || page.content.length === 0);
        this.historialLoading.set(false);
      },
      error: (err: unknown) => {
        this.historialLoading.set(false);
        this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo cargar el historial.');
      },
    });
  }
}
