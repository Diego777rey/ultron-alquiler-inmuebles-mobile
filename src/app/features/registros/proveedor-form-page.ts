import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, debounceTime, distinctUntilChanged, map, of, switchMap } from 'rxjs';
import { UppercaseDirective } from '../../shared/directives/uppercase.directive';
import { ConsultaRucService, datosDesdeSet, esRucConsultable } from '../../shared/services/consulta-ruc.service';
import { GraphqlRequestError } from '../../shared/services/graphql.service';
import { RegistroDocumento } from './registros.models';
import { RegistrosService } from './registros.service';

@Component({
  selector: 'app-proveedor-form-page',
  imports: [ReactiveFormsModule, RouterLink, UppercaseDirective],
  template: `
    <section>
      <header class="page-header">
        <a class="back-link" [routerLink]="id ? ['/proveedores', id] : '/proveedores'" aria-label="Volver">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path fill="currentColor" d="M15.4 5.4 8.8 12l6.6 6.6-1.4 1.4L6 12l8-8z" />
          </svg>
        </a>
        <h1>{{ registroId() ? 'Editar proveedor' : 'Registrar proveedor' }}</h1>
      </header>

      <form class="form-card glass-panel" [formGroup]="form" (ngSubmit)="save()">
        @if (error()) {
          <div class="error-banner" role="alert">{{ error() }}</div>
        }

        <div>
          <label class="field-label" for="ruc">RUC</label>
          <div class="glass-field" [class.is-invalid]="form.controls.ruc.invalid && form.controls.ruc.touched">
            <input id="ruc" formControlName="ruc" appUppercase />
          </div>
          @if (lookupHint()) {
            <p class="lookup-hint">{{ lookupHint() }}</p>
          }
        </div>

        <div>
          <label class="field-label" for="tipoPersona">Tipo de persona</label>
          <div class="glass-field">
            <select id="tipoPersona" formControlName="tipoPersona">
              <option value="JURIDICA">Jurídica</option>
              <option value="FISICA">Física</option>
            </select>
          </div>
        </div>

        @if (form.controls.tipoPersona.value === 'FISICA') {
          <div>
            <label class="field-label" for="nombre">Nombre</label>
            <div class="glass-field">
              <input id="nombre" formControlName="nombre" appUppercase />
            </div>
          </div>
          <div>
            <label class="field-label" for="apellido">Apellido</label>
            <div class="glass-field">
              <input id="apellido" formControlName="apellido" appUppercase />
            </div>
          </div>
        } @else {
          <div>
            <label class="field-label" for="razonSocial">Razón social</label>
            <div class="glass-field">
              <input id="razonSocial" formControlName="razonSocial" appUppercase />
            </div>
          </div>
          <div>
            <label class="field-label" for="nombreComercial">Nombre comercial</label>
            <div class="glass-field">
              <input id="nombreComercial" formControlName="nombreComercial" appUppercase />
            </div>
          </div>
        }

        <div>
          <label class="field-label" for="telefono">Teléfono</label>
          <div class="glass-field">
            <input id="telefono" formControlName="telefono" />
          </div>
        </div>
        <div>
          <label class="field-label" for="email">Email</label>
          <div class="glass-field">
            <input id="email" type="email" formControlName="email" />
          </div>
        </div>
        <div>
          <label class="field-label" for="ciudad">Ciudad</label>
          <div class="glass-field">
            <input id="ciudad" formControlName="ciudad" appUppercase />
          </div>
        </div>
        <div>
          <label class="field-label" for="direccion">Dirección</label>
          <div class="glass-field">
            <input id="direccion" formControlName="direccion" appUppercase />
          </div>
        </div>

        <label class="check-row">
          <input type="checkbox" formControlName="activo" />
          Activo
        </label>

        <button type="submit" class="btn-cta" [disabled]="saving()">
          {{ saving() ? 'Guardando…' : registroId() ? 'Guardar cambios' : 'Registrar' }}
        </button>
      </form>
    </section>
  `,
})
export class ProveedorFormPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly registros = inject(RegistrosService);
  private readonly consultaRuc = inject(ConsultaRucService);

  readonly id = this.route.snapshot.paramMap.get('id');
  readonly registroId = signal<string | null>(this.id);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly lookupHint = signal<string | null>(null);

  readonly form = this.fb.group({
    ruc: ['', Validators.required],
    tipoPersona: ['JURIDICA', Validators.required],
    nombre: [''],
    apellido: [''],
    razonSocial: [''],
    nombreComercial: [''],
    telefono: [''],
    email: ['', Validators.email],
    ciudad: [''],
    direccion: [''],
    activo: [true],
  });

  constructor() {
    if (this.id) {
      this.registros.buscarProveedor(this.id).subscribe({
        next: (item) => {
          if (!item) {
            this.error.set('No se encontró el proveedor.');
            return;
          }
          this.form.patchValue({
            ruc: item.ruc,
            tipoPersona: item.tipo_persona,
            nombre: item.nombre ?? '',
            apellido: item.apellido ?? '',
            razonSocial: item.razon_social ?? '',
            nombreComercial: item.nombre_comercial ?? '',
            telefono: item.telefono ?? '',
            email: item.email ?? '',
            ciudad: item.ciudad ?? '',
            direccion: item.direccion ?? '',
            activo: item.activo !== false,
          });
        },
        error: (err: unknown) => {
          this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo cargar el proveedor.');
        },
      });
      return;
    }

    this.form.controls.ruc.valueChanges
      .pipe(
        takeUntilDestroyed(),
        debounceTime(450),
        map((value) => value.trim()),
        distinctUntilChanged(),
        switchMap((documento) => this.buscar(documento)),
      )
      .subscribe((resultado) => this.aplicarBusqueda(resultado));
  }

  save(): void {
    const raw = this.form.getRawValue();
    if (this.form.controls.ruc.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (raw.tipoPersona === 'FISICA' && !raw.nombre.trim()) {
      this.error.set('El nombre es obligatorio para persona física.');
      return;
    }
    if (raw.tipoPersona === 'JURIDICA' && !raw.razonSocial.trim()) {
      this.error.set('La razón social es obligatoria para persona jurídica.');
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.registros
      .guardarProveedor(this.registroId(), {
        tipoPersona: raw.tipoPersona,
        nombre: raw.nombre || null,
        apellido: raw.apellido || null,
        razonSocial: raw.razonSocial || null,
        nombreComercial: raw.nombreComercial || null,
        ruc: raw.ruc,
        documento: raw.ruc,
        telefono: raw.telefono || null,
        email: raw.email || null,
        ciudad: raw.ciudad || null,
        direccion: raw.direccion || null,
        activo: raw.activo,
      })
      .subscribe({
        next: (saved) => {
          this.saving.set(false);
          void this.router.navigate(['/proveedores', saved.id_proveedor]);
        },
        error: (err: unknown) => {
          this.saving.set(false);
          this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo guardar el proveedor.');
        },
      });
  }

  private buscar(documento: string) {
    if (!documento) {
      return of(null);
    }
    return this.registros.buscarRegistroPorDocumento(documento).pipe(
      catchError(() => of(null)),
      switchMap((registro) => {
        if (registro?.persona || registro?.proveedor || registro?.cliente || registro?.funcionario || registro?.propietario) {
          return of({ tipo: 'bd' as const, registro });
        }
        if (!esRucConsultable(documento)) {
          return of({ tipo: 'manual' as const });
        }
        this.lookupHint.set('Consultando la SET…');
        return this.consultaRuc.consultar(documento).pipe(
          map((contribuyente) =>
            contribuyente ? { tipo: 'set' as const, contribuyente } : { tipo: 'manual' as const },
          ),
          catchError((err: unknown) =>
            of({
              tipo: 'error' as const,
              mensaje: err instanceof Error ? err.message : 'No se pudo consultar la SET.',
            }),
          ),
        );
      }),
    );
  }

  private aplicarBusqueda(
    resultado:
      | { tipo: 'bd'; registro: RegistroDocumento }
      | { tipo: 'set'; contribuyente: import('../../shared/services/consulta-ruc.service').ContribuyenteRuc }
      | { tipo: 'manual' }
      | { tipo: 'error'; mensaje: string }
      | null,
  ): void {
    if (!resultado) {
      this.registroId.set(null);
      this.lookupHint.set(null);
      return;
    }
    if (resultado.tipo === 'bd') {
      this.cargarDesdeBase(resultado.registro);
      return;
    }
    this.registroId.set(null);
    if (resultado.tipo === 'set') {
      const datos = datosDesdeSet(resultado.contribuyente);
      this.form.patchValue({
        tipoPersona: datos.tipoPersona,
        nombre: datos.nombre,
        apellido: datos.apellido,
        razonSocial: datos.tipoPersona === 'JURIDICA' ? datos.nombre : '',
      });
      this.lookupHint.set('Datos obtenidos de la SET.');
      return;
    }
    if (resultado.tipo === 'error') {
      this.lookupHint.set(resultado.mensaje);
      return;
    }
    this.lookupHint.set('No figura en la base ni en la SET. Completá los datos a mano.');
  }

  private cargarDesdeBase(registro: RegistroDocumento): void {
    if (registro.proveedor) {
      const item = registro.proveedor;
      this.registroId.set(item.id_proveedor);
      this.form.patchValue({
        ruc: item.ruc,
        tipoPersona: item.tipo_persona,
        nombre: item.nombre ?? '',
        apellido: item.apellido ?? '',
        razonSocial: item.razon_social ?? '',
        nombreComercial: item.nombre_comercial ?? '',
        telefono: item.telefono ?? '',
        email: item.email ?? '',
        ciudad: item.ciudad ?? '',
        direccion: item.direccion ?? '',
        activo: item.activo !== false,
      });
      this.lookupHint.set('Este RUC ya es proveedor. Se cargaron sus datos.');
      return;
    }

    this.registroId.set(null);
    const persona = registro.persona ?? registro.cliente?.persona ?? registro.funcionario?.persona ?? registro.propietario?.persona;
    if (persona) {
      const juridica = !persona.apellido;
      this.form.patchValue({
        tipoPersona: juridica ? 'JURIDICA' : 'FISICA',
        nombre: juridica ? '' : persona.nombre,
        apellido: persona.apellido ?? '',
        razonSocial: juridica ? persona.nombre : '',
        telefono: persona.telefono ?? '',
        email: persona.email ?? '',
        direccion: persona.direccion ?? '',
      });
    }
    const roles = [
      registro.cliente ? 'cliente' : null,
      registro.funcionario ? 'funcionario' : null,
      registro.propietario ? 'propietario' : null,
    ].filter((item): item is string => !!item);
    this.lookupHint.set(
      roles.length
        ? `Ya está registrado como ${roles.join(', ')}. Se cargaron los datos de la persona.`
        : 'Se cargaron los datos de la persona.',
    );
  }
}
