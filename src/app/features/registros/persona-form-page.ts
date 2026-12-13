import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, debounceTime, distinctUntilChanged, map, of, switchMap } from 'rxjs';
import { UppercaseDirective } from '../../shared/directives/uppercase.directive';
import { ConsultaRucService, datosDesdeSet, esRucConsultable } from '../../shared/services/consulta-ruc.service';
import { GraphqlRequestError } from '../../shared/services/graphql.service';
import { Persona, RegistroDocumento } from './registros.models';
import { RegistrosService } from './registros.service';

type PersonaEntidad = 'clientes' | 'funcionarios' | 'propietarios';

@Component({
  selector: 'app-persona-form-page',
  imports: [ReactiveFormsModule, RouterLink, UppercaseDirective],
  template: `
    <section>
      <header class="page-header">
        <a class="back-link" [routerLink]="backLink()" aria-label="Volver">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path fill="currentColor" d="M15.4 5.4 8.8 12l6.6 6.6-1.4 1.4L6 12l8-8z" />
          </svg>
        </a>
        <h1>{{ heading() }}</h1>
      </header>

      <form class="form-card glass-panel" [formGroup]="form" (ngSubmit)="save()">
        @if (error()) {
          <div class="error-banner" role="alert">{{ error() }}</div>
        }

        <div>
          <label class="field-label" for="documento">CI/RUC</label>
          <div class="glass-field" [class.is-invalid]="invalid('documento')">
            <input id="documento" formControlName="documento" appUppercase />
          </div>
          @if (lookupHint()) {
            <p class="lookup-hint">{{ lookupHint() }}</p>
          }
        </div>

        <div>
          <label class="field-label" for="nombre">Nombre</label>
          <div class="glass-field" [class.is-invalid]="invalid('nombre')">
            <input id="nombre" formControlName="nombre" appUppercase />
          </div>
        </div>

        <div>
          <label class="field-label" for="apellido">Apellido</label>
          <div class="glass-field">
            <input id="apellido" formControlName="apellido" appUppercase />
          </div>
        </div>

        <div>
          <label class="field-label" for="telefono">Teléfono</label>
          <div class="glass-field">
            <input id="telefono" formControlName="telefono" appUppercase />
          </div>
        </div>

        <div>
          <label class="field-label" for="email">Email</label>
          <div class="glass-field" [class.is-invalid]="invalid('email')">
            <input id="email" type="email" formControlName="email" />
          </div>
        </div>

        <div>
          <label class="field-label" for="direccion">Dirección</label>
          <div class="glass-field">
            <input id="direccion" formControlName="direccion" appUppercase />
          </div>
        </div>

        @if (entidad === 'clientes') {
          <div>
            <label class="field-label" for="tipo">Tipo</label>
            <div class="glass-field">
              <select id="tipo" formControlName="tipo">
                <option value="PERSONA FISICA">Persona física</option>
                <option value="PERSONA JURIDICA">Persona jurídica</option>
              </select>
            </div>
          </div>
        }

        @if (entidad === 'funcionarios') {
          <div>
            <label class="field-label" for="tipoContrato">Tipo de funcionario</label>
            <div class="glass-field">
              <select id="tipoContrato" formControlName="tipoContrato">
                <option value="CONTRATADO">Contratado</option>
                <option value="DIARISTA">Diarista</option>
              </select>
            </div>
          </div>
          <div>
            <label class="field-label" for="sector">Sector</label>
            <div class="glass-field">
              <input id="sector" formControlName="sector" appUppercase />
            </div>
          </div>
          <div>
            <label class="field-label" for="sueldo">Sueldo</label>
            <div class="glass-field">
              <input id="sueldo" type="number" min="0" step="0.01" formControlName="sueldo" />
            </div>
          </div>
          <div>
            <label class="field-label" for="fechaIngreso">Fecha de ingreso</label>
            <div class="glass-field">
              <input id="fechaIngreso" type="date" formControlName="fechaIngreso" />
            </div>
          </div>
        }

        @if (entidad === 'propietarios') {
          <div>
            <label class="field-label" for="tipoPropietario">Tipo</label>
            <div class="glass-field">
              <select id="tipoPropietario" formControlName="tipo">
                <option value="PERSONA FISICA">Persona física</option>
                <option value="PERSONA JURIDICA">Persona jurídica</option>
              </select>
            </div>
          </div>
          <div>
            <label class="field-label" for="observaciones">Observaciones</label>
            <div class="glass-field">
              <textarea id="observaciones" formControlName="observaciones"></textarea>
            </div>
          </div>
        }

        @if (entidad === 'clientes') {
          <label class="check-row">
            <input type="checkbox" formControlName="esInquilino" />
            Inquilino
          </label>
        }

        <label class="check-row">
          <input type="checkbox" formControlName="estado" />
          Activo
        </label>

        <button type="submit" class="btn-cta" [disabled]="saving()">
          {{ saving() ? 'Guardando…' : registroId() ? 'Guardar cambios' : 'Registrar' }}
        </button>
      </form>
    </section>
  `,
})
export class PersonaFormPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly registros = inject(RegistrosService);
  private readonly consultaRuc = inject(ConsultaRucService);

  readonly entidad = this.route.snapshot.data['entidad'] as PersonaEntidad;
  readonly id = this.route.snapshot.paramMap.get('id');
  readonly registroId = signal<string | null>(this.id);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly lookupHint = signal<string | null>(null);

  readonly form = this.fb.group({
    documento: ['', Validators.required],
    nombre: ['', Validators.required],
    apellido: [''],
    telefono: [''],
    email: ['', Validators.email],
    direccion: [''],
    tipo: ['PERSONA FISICA'],
    tipoContrato: ['CONTRATADO'],
    sector: [''],
    sueldo: [0],
    fechaIngreso: [''],
    observaciones: [''],
    estado: [true],
    esInquilino: [false],
  });

  constructor() {
    if (this.id) {
      this.load(this.id);
    } else {
      this.form.controls.documento.valueChanges
        .pipe(
          takeUntilDestroyed(),
          debounceTime(450),
          map((value) => value.trim()),
          distinctUntilChanged(),
          switchMap((documento) => this.buscar(documento)),
        )
        .subscribe((resultado) => this.aplicarBusqueda(resultado));
    }
  }

  heading(): string {
    const accion = this.registroId() ? 'Editar' : 'Registrar';
    if (this.entidad === 'funcionarios') return `${accion} funcionario`;
    if (this.entidad === 'propietarios') return `${accion} propietario`;
    return `${accion} cliente`;
  }

  backLink(): string {
    return this.id ? `/${this.entidad}/${this.id}` : `/${this.entidad}`;
  }

  invalid(control: 'documento' | 'nombre' | 'email'): boolean {
    const field = this.form.controls[control];
    return field.invalid && field.touched;
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    const persona = {
      nombre: raw.nombre,
      apellido: raw.apellido || null,
      documento: raw.documento,
      email: raw.email || null,
      telefono: raw.telefono || null,
      direccion: raw.direccion || null,
      estado: raw.estado ? 'ACTIVO' : 'INACTIVO',
    };
    const id = this.registroId();

    this.saving.set(true);
    this.error.set(null);

    const fail = (err: unknown) => {
      this.saving.set(false);
      this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo guardar.');
    };

    if (this.entidad === 'clientes') {
      this.registros
        .guardarCliente(id, {
          persona,
          ruc: raw.documento,
          tipoCliente: raw.tipo,
          estado: raw.estado,
          esInquilino: raw.esInquilino,
        })
        .subscribe({
          next: (saved) => {
            this.saving.set(false);
            void this.router.navigate(['/clientes', saved.id_cliente]);
          },
          error: fail,
        });
      return;
    }

    if (this.entidad === 'funcionarios') {
      this.registros
        .guardarFuncionario(id, {
          persona,
          sector: raw.sector || null,
          tipoContrato: raw.tipoContrato,
          sueldo: raw.sueldo,
          fechaIngreso: raw.fechaIngreso || null,
          estado: raw.estado,
        })
        .subscribe({
          next: (saved) => {
            this.saving.set(false);
            void this.router.navigate(['/funcionarios', saved.id_funcionario]);
          },
          error: fail,
        });
      return;
    }

    this.registros
      .guardarPropietario(id, {
        persona,
        ruc: raw.documento,
        tipoPropietario: raw.tipo,
        observaciones: raw.observaciones || null,
        estado: raw.estado,
      })
      .subscribe({
        next: (saved) => {
          this.saving.set(false);
          void this.router.navigate(['/propietarios', saved.id_propietario]);
        },
        error: fail,
      });
  }

  private buscar(documento: string) {
    if (!documento) {
      return of(null);
    }
    return this.registros.buscarRegistroPorDocumento(documento).pipe(
      catchError(() => of(null)),
      switchMap((registro) => {
        if (registro?.persona || registro?.cliente || registro?.funcionario || registro?.propietario || registro?.proveedor) {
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
        nombre: datos.nombre,
        apellido: datos.apellido,
        tipo: datos.tipoRegistro,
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
    const persona =
      registro.persona ??
      registro.cliente?.persona ??
      registro.funcionario?.persona ??
      registro.propietario?.persona ??
      null;
    if (persona) {
      this.patchPersona(persona);
    } else if (registro.proveedor) {
      this.form.patchValue({
        nombre: registro.proveedor.nombre || registro.proveedor.razon_social || '',
        apellido: registro.proveedor.apellido ?? '',
        telefono: registro.proveedor.telefono ?? '',
        email: registro.proveedor.email ?? '',
        direccion: registro.proveedor.direccion ?? '',
      });
    }

    const roles = [
      registro.cliente ? 'cliente' : null,
      registro.funcionario ? 'funcionario' : null,
      registro.propietario ? 'propietario' : null,
      registro.proveedor ? 'proveedor' : null,
    ].filter((item): item is string => !!item);

    if (this.entidad === 'clientes' && registro.cliente) {
      this.registroId.set(registro.cliente.id_cliente);
      this.form.patchValue({
        tipo: registro.cliente.tipoCliente || 'PERSONA FISICA',
        esInquilino: registro.cliente.esInquilino === true,
        estado: registro.cliente.estado !== false,
      });
      this.lookupHint.set('Este documento ya es cliente. Se cargaron sus datos.');
      return;
    }
    if (this.entidad === 'funcionarios' && registro.funcionario) {
      this.registroId.set(registro.funcionario.id_funcionario);
      this.form.patchValue({
        sector: registro.funcionario.sector ?? '',
        tipoContrato: registro.funcionario.tipoContrato || 'CONTRATADO',
        sueldo: Number(registro.funcionario.sueldo ?? 0),
        fechaIngreso: registro.funcionario.fechaIngreso ?? '',
        estado: registro.funcionario.estado !== false,
      });
      this.lookupHint.set('Este documento ya es funcionario. Se cargaron sus datos.');
      return;
    }
    if (this.entidad === 'propietarios' && registro.propietario) {
      this.registroId.set(registro.propietario.id_propietario);
      this.form.patchValue({
        tipo: registro.propietario.tipoPropietario || 'PERSONA FISICA',
        observaciones: registro.propietario.observaciones ?? '',
        estado: registro.propietario.estado !== false,
      });
      this.lookupHint.set('Este documento ya es propietario. Se cargaron sus datos.');
      return;
    }

    this.registroId.set(null);
    this.lookupHint.set(
      roles.length
        ? `Ya está registrado como ${roles.join(', ')}. Se cargaron los datos de la persona.`
        : 'Se cargaron los datos de la persona.',
    );
  }

  private load(id: string): void {
    const fail = (err: unknown) => {
      this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo cargar el registro.');
    };

    if (this.entidad === 'clientes') {
      this.registros.buscarCliente(id).subscribe({
        next: (item) => this.applyPersona(item, item?.tipoCliente),
        error: fail,
      });
      return;
    }

    if (this.entidad === 'funcionarios') {
      this.registros.buscarFuncionario(id).subscribe({
        next: (item) => {
          this.applyPersona(item, 'PERSONA FISICA');
          if (item) {
            this.form.patchValue({
              sector: item.sector ?? '',
              tipoContrato: item.tipoContrato || 'CONTRATADO',
              sueldo: Number(item.sueldo ?? 0),
              fechaIngreso: item.fechaIngreso ?? '',
            });
          }
        },
        error: fail,
      });
      return;
    }

    this.registros.buscarPropietario(id).subscribe({
      next: (item) => {
        this.applyPersona(item, item?.tipoPropietario);
        if (item) {
          this.form.patchValue({ observaciones: item.observaciones ?? '' });
        }
      },
      error: fail,
    });
  }

  private applyPersona(
    item: { persona: Persona; estado?: boolean | null; esInquilino?: boolean | null } | null,
    tipo: string | null | undefined,
  ): void {
    if (!item) {
      this.error.set('No se encontró el registro.');
      return;
    }
    this.patchPersona(item.persona);
    this.form.patchValue({
      estado: item.estado !== false,
      tipo: tipo || 'PERSONA FISICA',
      esInquilino: item.esInquilino === true,
    });
  }

  private patchPersona(persona: Persona): void {
    this.form.patchValue({
      documento: persona.documento,
      nombre: persona.nombre,
      apellido: persona.apellido ?? '',
      telefono: persona.telefono ?? '',
      email: persona.email ?? '',
      direccion: persona.direccion ?? '',
    });
  }
}
