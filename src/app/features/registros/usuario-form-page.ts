import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { UppercaseDirective } from '../../shared/directives/uppercase.directive';
import { RegistrosService } from './registros.service';
import { Funcionario, Propietario, RoleOption, nombrePersona } from './registros.models';
import { GraphqlRequestError } from '../../shared/services/graphql.service';

@Component({
  selector: 'app-usuario-form-page',
  imports: [ReactiveFormsModule, RouterLink, UppercaseDirective],
  template: `
    <section>
      <header class="page-header">
        <a class="back-link" [routerLink]="backLink()" aria-label="Volver">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path fill="currentColor" d="M15.4 5.4 8.8 12l6.6 6.6-1.4 1.4L6 12l8-8z" />
          </svg>
        </a>
        <h1>{{ id ? 'Editar usuario' : 'Asignar usuario' }}</h1>
      </header>

      <form class="form-card glass-panel" [formGroup]="form" (ngSubmit)="save()">
        @if (error()) {
          <div class="error-banner" role="alert">{{ error() }}</div>
        }

        <div>
          <label class="field-label" for="username">Usuario</label>
          <div class="glass-field" [class.is-invalid]="form.controls.username.invalid && form.controls.username.touched">
            <input id="username" formControlName="username" appUppercase autocomplete="username" />
          </div>
        </div>

        <div>
          <label class="field-label" for="password">{{ id ? 'Nueva contraseña' : 'Contraseña' }}</label>
          <div class="glass-field">
            <input id="password" type="password" formControlName="password" autocomplete="new-password" />
          </div>
        </div>

        <div>
          <label class="field-label" for="email">Email</label>
          <div class="glass-field">
            <input id="email" type="email" formControlName="email" />
          </div>
        </div>

        @if (!lockedTitular()) {
          <div>
            <label class="field-label" for="tipoTitular">Vincular a</label>
            <div class="glass-field">
              <select id="tipoTitular" formControlName="tipoTitular">
                <option value="funcionario">Funcionario</option>
                <option value="propietario">Propietario</option>
              </select>
            </div>
          </div>

          @if (form.controls.tipoTitular.value === 'funcionario') {
            <div>
              <label class="field-label" for="idFuncionario">Funcionario</label>
              <div class="glass-field">
                <select id="idFuncionario" formControlName="idFuncionario">
                  <option value="">Seleccionar</option>
                  @for (item of funcionarios(); track item.id_funcionario) {
                    <option [value]="item.id_funcionario">{{ etiquetaFuncionario(item) }}</option>
                  }
                </select>
              </div>
            </div>
          } @else {
            <div>
              <label class="field-label" for="idPropietario">Propietario</label>
              <div class="glass-field">
                <select id="idPropietario" formControlName="idPropietario">
                  <option value="">Seleccionar</option>
                  @for (item of propietarios(); track item.id_propietario) {
                    <option [value]="item.id_propietario">{{ etiquetaPropietario(item) }}</option>
                  }
                </select>
              </div>
            </div>
          }
        } @else {
          <p class="record-meta">{{ titularLabel() }}</p>
        }

        <div>
          <label class="field-label" for="roleId">Rol</label>
          <div class="glass-field">
            <select id="roleId" formControlName="roleId">
              <option value="">Sin rol</option>
              @for (role of roles(); track role.id) {
                <option [value]="role.id">{{ role.descripcion }}</option>
              }
            </select>
          </div>
        </div>

        <label class="check-row">
          <input type="checkbox" formControlName="activo" />
          Activo
        </label>

        <button type="submit" class="btn-cta" [disabled]="saving()">
          {{ saving() ? 'Guardando…' : 'Guardar usuario' }}
        </button>
      </form>
    </section>
  `,
})
export class UsuarioFormPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly registros = inject(RegistrosService);

  readonly id = this.route.snapshot.paramMap.get('id');
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly roles = signal<RoleOption[]>([]);
  readonly funcionarios = signal<Funcionario[]>([]);
  readonly propietarios = signal<Propietario[]>([]);
  readonly lockedTitular = signal(false);
  readonly titularLabel = signal('');

  readonly form = this.fb.group({
    username: ['', Validators.required],
    password: [''],
    email: ['', Validators.email],
    tipoTitular: ['funcionario'],
    idFuncionario: [''],
    idPropietario: [''],
    roleId: [''],
    activo: [true],
  });

  constructor() {
    const funcionarioId = this.route.snapshot.queryParamMap.get('funcionario');
    const propietarioId = this.route.snapshot.queryParamMap.get('propietario');
    if (funcionarioId) {
      this.lockedTitular.set(true);
      this.form.patchValue({ tipoTitular: 'funcionario', idFuncionario: funcionarioId });
      this.titularLabel.set('Usuario del funcionario');
    }
    if (propietarioId) {
      this.lockedTitular.set(true);
      this.form.patchValue({ tipoTitular: 'propietario', idPropietario: propietarioId });
      this.titularLabel.set('Usuario del propietario');
    }

    this.registros.listarRoles().subscribe({ next: (roles) => this.roles.set(roles) });
    this.registros.listarFuncionarios('', 0, 100).subscribe({
      next: (page) => this.funcionarios.set(page.content.filter((item) => !item.usuario || item.usuario.id === this.id)),
    });
    this.registros.listarPropietarios('', 0, 100).subscribe({
      next: (page) => this.propietarios.set(page.content.filter((item) => !item.usuario || item.usuario.id === this.id)),
    });

    if (this.id) {
      this.registros.buscarUsuario(this.id).subscribe({
        next: (usuario) => {
          if (!usuario) {
            this.error.set('No se encontró el usuario.');
            return;
          }
          this.lockedTitular.set(true);
          this.form.patchValue({
            username: usuario.username,
            email: usuario.email ?? '',
            activo: usuario.activo !== false,
            tipoTitular: usuario.id_propietario ? 'propietario' : 'funcionario',
            idFuncionario: usuario.id_funcionario ?? '',
            idPropietario: usuario.id_propietario ?? '',
            roleId: usuario.roles?.[0]?.id ?? '',
          });
          this.titularLabel.set(
            usuario.propietario
              ? `Propietario · ${nombrePersona(usuario.propietario.persona)}`
              : `Funcionario · ${nombrePersona(usuario.funcionario?.persona)}`,
          );
        },
        error: (err: unknown) => {
          this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo cargar el usuario.');
        },
      });
    }
  }

  backLink(): string {
    const funcionarioId = this.route.snapshot.queryParamMap.get('funcionario');
    const propietarioId = this.route.snapshot.queryParamMap.get('propietario');
    if (funcionarioId) return `/funcionarios/${funcionarioId}`;
    if (propietarioId) return `/propietarios/${propietarioId}`;
    return this.id ? `/usuarios/${this.id}` : '/usuarios';
  }

  etiquetaFuncionario(item: Funcionario): string {
    return `${nombrePersona(item.persona)} · ${item.persona.documento}`;
  }

  etiquetaPropietario(item: Propietario): string {
    return `${nombrePersona(item.persona)} · ${item.persona.documento}`;
  }

  save(): void {
    if (this.form.controls.username.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    if (!this.id && !raw.password.trim()) {
      this.error.set('La contraseña es obligatoria.');
      return;
    }
    const idFuncionario = raw.tipoTitular === 'funcionario' ? raw.idFuncionario : '';
    const idPropietario = raw.tipoTitular === 'propietario' ? raw.idPropietario : '';
    if (!idFuncionario && !idPropietario) {
      this.error.set('Elegí un funcionario o un propietario.');
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.registros
      .guardarUsuario(this.id, {
        username: raw.username,
        password: raw.password.trim() || null,
        email: raw.email || null,
        activo: raw.activo,
        id_funcionario: idFuncionario || null,
        id_propietario: idPropietario || null,
        roleIds: raw.roleId ? [raw.roleId] : [],
      })
      .subscribe({
        next: (saved) => {
          this.saving.set(false);
          void this.router.navigate(['/usuarios', saved.id]);
        },
        error: (err: unknown) => {
          this.saving.set(false);
          this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo guardar el usuario.');
        },
      });
  }
}
