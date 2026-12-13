import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { UppercaseDirective } from '../../shared/directives/uppercase.directive';
import { GraphqlRequestError } from '../../shared/services/graphql.service';
import { Categoria, TipoInmueble } from './inmuebles.models';
import { InmueblesService } from './inmuebles.service';

@Component({
  selector: 'app-inmueble-form-page',
  imports: [ReactiveFormsModule, RouterLink, UppercaseDirective],
  template: `
    <section>
      <header class="page-header">
        <a class="back-link" [routerLink]="id ? ['/inmuebles', id] : '/inmuebles'" aria-label="Volver">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path fill="currentColor" d="M15.4 5.4 8.8 12l6.6 6.6-1.4 1.4L6 12l8-8z" />
          </svg>
        </a>
        <h1>{{ id ? 'Editar inmueble' : 'Registrar inmueble' }}</h1>
      </header>

      <form class="form-card glass-panel" [formGroup]="form" (ngSubmit)="save()">
        @if (error()) {
          <div class="error-banner" role="alert">{{ error() }}</div>
        }

        <div>
          <label class="field-label" for="nombre">Nombre</label>
          <div class="glass-field" [class.is-invalid]="form.controls.nombre.invalid && form.controls.nombre.touched">
            <input id="nombre" formControlName="nombre" appUppercase />
          </div>
        </div>

        <div>
          <label class="field-label" for="ubicacion">Ubicación</label>
          <div class="glass-field">
            <input id="ubicacion" formControlName="ubicacion" appUppercase />
          </div>
        </div>

        <div>
          <label class="field-label" for="tipo">Tipo</label>
          <div class="glass-field">
            <select id="tipo" formControlName="tipo">
              <option value="TERRENO">Terreno</option>
              <option value="LOTE">Lote</option>
            </select>
          </div>
        </div>

        <label class="check-row">
          <input type="checkbox" formControlName="tieneCasa" />
          Tiene casa
        </label>

        @if (form.controls.tieneCasa.value) {
          <div>
            <label class="field-label" for="idCategoriaCasa">Categoría de casa</label>
            <div class="glass-field">
              <select id="idCategoriaCasa" formControlName="idCategoriaCasa">
                <option value="">Elegí una categoría</option>
                @for (item of categoriasCasa(); track item.id_categoria) {
                  <option [value]="item.id_categoria">{{ item.nombre }}</option>
                }
              </select>
            </div>
          </div>
          <div>
            <label class="field-label" for="precioCasa">Precio de la casa</label>
            <div class="glass-field">
              <input id="precioCasa" type="number" min="1" step="1" formControlName="precioCasa" />
            </div>
          </div>
        }

        @if (form.controls.tipo.value === 'LOTE') {
          <div>
            <label class="field-label" for="hectareasTotales">Hectáreas totales</label>
            <div class="glass-field">
              <input id="hectareasTotales" type="number" min="0" step="0.01" formControlName="hectareasTotales" />
            </div>
          </div>
          <div>
            <label class="field-label" for="idCategoriaMecanizada">Categoría de mecanizada</label>
            <div class="glass-field">
              <select id="idCategoriaMecanizada" formControlName="idCategoriaMecanizada">
                <option value="">Sin mecanizada</option>
                @for (item of categoriasMecanizada(); track item.id_categoria) {
                  <option [value]="item.id_categoria">{{ item.nombre }}</option>
                }
              </select>
            </div>
          </div>
          @if (form.controls.idCategoriaMecanizada.value) {
            <div>
              <label class="field-label" for="hectareasMecanizada">Hectáreas mecanizadas</label>
              <div class="glass-field">
                <input id="hectareasMecanizada" type="number" min="0" step="0.01" formControlName="hectareasMecanizada" />
              </div>
            </div>
            <div>
              <label class="field-label" for="precioMecanizada">Precio de la mecanizada</label>
              <div class="glass-field">
                <input id="precioMecanizada" type="number" min="1" step="1" formControlName="precioMecanizada" />
              </div>
            </div>
          }
        }

        <div>
          <label class="field-label" for="idCategoriaPastura">Categoría de pastura</label>
          <div class="glass-field">
            <select id="idCategoriaPastura" formControlName="idCategoriaPastura">
              <option value="">Sin pastura</option>
              @for (item of categoriasPastura(); track item.id_categoria) {
                <option [value]="item.id_categoria">{{ item.nombre }}</option>
              }
            </select>
          </div>
        </div>

        @if (form.controls.idCategoriaPastura.value) {
          <div>
            <label class="field-label" for="hectareasPastura">Hectáreas de pastura</label>
            <div class="glass-field">
              <input id="hectareasPastura" type="number" min="0" step="0.01" formControlName="hectareasPastura" />
            </div>
          </div>
          <div>
            <label class="field-label" for="precioPastura">Precio de la pastura</label>
            <div class="glass-field">
              <input id="precioPastura" type="number" min="1" step="1" formControlName="precioPastura" />
            </div>
          </div>
        }

        <div>
          <label class="field-label" for="idCategoriaBosque">Categoría de bosque</label>
          <div class="glass-field">
            <select id="idCategoriaBosque" formControlName="idCategoriaBosque">
              <option value="">Sin bosque</option>
              @for (item of categoriasBosque(); track item.id_categoria) {
                <option [value]="item.id_categoria">{{ item.nombre }}</option>
              }
            </select>
          </div>
        </div>

        @if (form.controls.idCategoriaBosque.value) {
          <div>
            <label class="field-label" for="hectareasBosque">Hectáreas de bosque</label>
            <div class="glass-field">
              <input id="hectareasBosque" type="number" min="0" step="0.01" formControlName="hectareasBosque" />
            </div>
          </div>
        }

        <div>
          <label class="field-label" for="observaciones">Observaciones</label>
          <div class="glass-field">
            <textarea id="observaciones" formControlName="observaciones"></textarea>
          </div>
        </div>

        <label class="check-row">
          <input type="checkbox" formControlName="estado" />
          Activo
        </label>

        <p class="record-meta">
          Si todavía no hay categorías, crealas en
          <a routerLink="/categorias/nuevo">Categorías</a>.
        </p>

        <button type="submit" class="btn-cta" [disabled]="saving()">
          {{ saving() ? 'Guardando…' : id ? 'Guardar cambios' : 'Registrar' }}
        </button>
      </form>
    </section>
  `,
})
export class InmuebleFormPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly inmuebles = inject(InmueblesService);

  readonly id = this.route.snapshot.paramMap.get('id');
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly categoriasCasa = signal<Categoria[]>([]);
  readonly categoriasMecanizada = signal<Categoria[]>([]);
  readonly categoriasPastura = signal<Categoria[]>([]);
  readonly categoriasBosque = signal<Categoria[]>([]);

  readonly form = this.fb.group({
    nombre: ['', Validators.required],
    ubicacion: [''],
    tipo: this.fb.control<TipoInmueble>('TERRENO'),
    tieneCasa: [false],
    idCategoriaCasa: [''],
    precioCasa: [0],
    hectareasTotales: [0],
    idCategoriaMecanizada: [''],
    hectareasMecanizada: [0],
    precioMecanizada: [0],
    idCategoriaPastura: [''],
    hectareasPastura: [0],
    precioPastura: [0],
    idCategoriaBosque: [''],
    hectareasBosque: [0],
    observaciones: [''],
    estado: [true],
  });

  constructor() {
    this.inmuebles.listarCategorias('CASA').subscribe({ next: (items) => this.categoriasCasa.set(items) });
    this.inmuebles.listarCategorias('MECANIZADA').subscribe({ next: (items) => this.categoriasMecanizada.set(items) });
    this.inmuebles.listarCategorias('PASTURA').subscribe({ next: (items) => this.categoriasPastura.set(items) });
    this.inmuebles.listarCategorias('BOSQUE').subscribe({ next: (items) => this.categoriasBosque.set(items) });
    if (this.id) {
      this.inmuebles.buscarInmueble(this.id).subscribe({
        next: (item) => {
          if (!item) {
            this.error.set('No se encontró el inmueble.');
            return;
          }
          this.form.patchValue({
            nombre: item.nombre,
            ubicacion: item.ubicacion ?? '',
            tipo: item.tipo,
            tieneCasa: item.tieneCasa === true,
            idCategoriaCasa: item.categoriaCasa?.id_categoria ?? '',
            precioCasa: Number(item.precioCasa ?? 0),
            hectareasTotales: Number(item.hectareasTotales ?? 0),
            idCategoriaMecanizada: item.categoriaMecanizada?.id_categoria ?? '',
            hectareasMecanizada: Number(item.hectareasMecanizada ?? 0),
            precioMecanizada: Number(item.precioMecanizada ?? 0),
            idCategoriaPastura: item.categoriaPastura?.id_categoria ?? '',
            hectareasPastura: Number(item.hectareasPastura ?? 0),
            precioPastura: Number(item.precioPastura ?? 0),
            idCategoriaBosque: item.categoriaBosque?.id_categoria ?? '',
            hectareasBosque: Number(item.hectareasBosque ?? 0),
            observaciones: item.observaciones ?? '',
            estado: item.estado !== false,
          });
        },
        error: (err: unknown) => {
          this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo cargar el inmueble.');
        },
      });
    }
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    this.saving.set(true);
    this.error.set(null);
    this.inmuebles
      .guardarInmueble(this.id, {
        nombre: raw.nombre,
        ubicacion: raw.ubicacion || null,
        tipo: raw.tipo,
        tieneCasa: raw.tieneCasa,
        idCategoriaCasa: raw.tieneCasa ? raw.idCategoriaCasa || null : null,
        precioCasa: raw.tieneCasa ? raw.precioCasa : null,
        hectareasTotales: raw.tipo === 'LOTE' ? raw.hectareasTotales : null,
        idCategoriaMecanizada: raw.tipo === 'LOTE' ? raw.idCategoriaMecanizada || null : null,
        hectareasMecanizada: raw.tipo === 'LOTE' && raw.idCategoriaMecanizada ? raw.hectareasMecanizada : null,
        precioMecanizada: raw.tipo === 'LOTE' && raw.idCategoriaMecanizada ? raw.precioMecanizada : null,
        idCategoriaPastura: raw.idCategoriaPastura || null,
        hectareasPastura: raw.idCategoriaPastura ? raw.hectareasPastura : null,
        precioPastura: raw.idCategoriaPastura ? raw.precioPastura : null,
        idCategoriaBosque: raw.idCategoriaBosque || null,
        hectareasBosque: raw.idCategoriaBosque ? raw.hectareasBosque : null,
        observaciones: raw.observaciones || null,
        estado: raw.estado,
      })
      .subscribe({
        next: (saved) => {
          this.saving.set(false);
          void this.router.navigate(['/inmuebles', saved.id_inmueble]);
        },
        error: (err: unknown) => {
          this.saving.set(false);
          this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo guardar.');
        },
      });
  }
}
