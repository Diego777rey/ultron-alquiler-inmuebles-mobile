import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { UppercaseDirective } from '../../shared/directives/uppercase.directive';
import { RegistrosService } from './registros.service';
import { GraphqlRequestError } from '../../shared/services/graphql.service';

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
          {{ saving() ? 'Guardando…' : id ? 'Guardar cambios' : 'Registrar' }}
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

  readonly entidad = this.route.snapshot.data['entidad'] as PersonaEntidad;
  readonly id = this.route.snapshot.paramMap.get('id');
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  readonly form = this.fb.group({
    documento: ['', Validators.required],
    nombre: ['', Validators.required],
    apellido: [''],
    telefono: [''],
    email: ['', Validators.email],
    direccion: [''],
    tipo: ['PERSONA FISICA'],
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
    }
  }

  heading(): string {
    const accion = this.id ? 'Editar' : 'Registrar';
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

    this.saving.set(true);
    this.error.set(null);

    const fail = (err: unknown) => {
      this.saving.set(false);
      this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo guardar.');
    };

    if (this.entidad === 'clientes') {
      this.registros
        .guardarCliente(this.id, {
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
        .guardarFuncionario(this.id, {
          persona,
          sector: raw.sector || null,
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
      .guardarPropietario(this.id, {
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
    item: { persona: { documento: string; nombre: string; apellido?: string | null; telefono?: string | null; email?: string | null; direccion?: string | null }; estado?: boolean | null } | null,
    tipo: string | null | undefined,
  ): void {
    if (!item) {
      this.error.set('No se encontró el registro.');
      return;
    }
    this.form.patchValue({
      documento: item.persona.documento,
      nombre: item.persona.nombre,
      apellido: item.persona.apellido ?? '',
      telefono: item.persona.telefono ?? '',
      email: item.persona.email ?? '',
      direccion: item.persona.direccion ?? '',
      estado: item.estado !== false,
      tipo: tipo || 'PERSONA FISICA',
      esInquilino: 'esInquilino' in item ? item.esInquilino === true : false,
    });
  }
}
