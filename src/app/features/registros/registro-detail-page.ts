import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { RegistrosService } from './registros.service';
import { nombrePersona } from './registros.models';
import { GraphqlRequestError } from '../../shared/services/graphql.service';

type Entidad = 'clientes' | 'funcionarios' | 'propietarios' | 'proveedores' | 'usuarios';

@Component({
  selector: 'app-registro-detail-page',
  imports: [RouterLink],
  template: `
    <section>
      <header class="page-header">
        <a class="back-link" [routerLink]="['/', entidad]" aria-label="Volver al listado">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path fill="currentColor" d="M15.4 5.4 8.8 12l6.6 6.6-1.4 1.4L6 12l8-8z" />
          </svg>
        </a>
        <h1>{{ title() }}</h1>
      </header>

      @if (loading()) {
        <p class="state-card glass-panel">Cargando…</p>
      } @else if (error()) {
        <div class="state-card glass-panel">
          <p class="error-banner" role="alert">{{ error() }}</p>
        </div>
      } @else {
        <article class="form-card glass-panel">
          @for (line of lines(); track line.label) {
            <div>
              <span class="field-label">{{ line.label }}</span>
              <strong>{{ line.value }}</strong>
            </div>
          }
        </article>

        <div class="detail-actions">
          <a class="btn-cta" [routerLink]="editLink()">Editar</a>
          @if (usuarioLink(); as link) {
            <a class="btn-ghost" [routerLink]="link.path" [queryParams]="link.query">{{ link.label }}</a>
          }
          <button type="button" class="btn-danger" (click)="remove()" [disabled]="saving()">Eliminar</button>
        </div>
      }
    </section>
  `,
})
export class RegistroDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly registros = inject(RegistrosService);

  readonly entidad = this.route.snapshot.data['entidad'] as Entidad;
  readonly id = this.route.snapshot.paramMap.get('id') ?? '';
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly title = signal('Detalle');
  readonly lines = signal<{ label: string; value: string }[]>([]);
  readonly usuarioLink = signal<{ path: string; query: Record<string, string>; label: string } | null>(null);

  constructor() {
    this.load();
  }

  editLink(): string {
    return `/${this.entidad}/${this.id}/editar`;
  }

  remove(): void {
    if (!window.confirm('¿Eliminar este registro?')) {
      return;
    }
    this.saving.set(true);
    const request =
      this.entidad === 'clientes'
        ? this.registros.eliminarCliente(this.id)
        : this.entidad === 'funcionarios'
          ? this.registros.eliminarFuncionario(this.id)
          : this.entidad === 'propietarios'
            ? this.registros.eliminarPropietario(this.id)
            : this.entidad === 'proveedores'
              ? this.registros.eliminarProveedor(this.id)
              : this.registros.eliminarUsuario(this.id);

    request.subscribe({
      next: () => {
        this.saving.set(false);
        void this.router.navigate(['/', this.entidad]);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo eliminar.');
      },
    });
  }

  private load(): void {
    const done = (title: string, lines: { label: string; value: string }[]) => {
      this.title.set(title);
      this.lines.set(lines);
      this.loading.set(false);
    };
    const fail = (err: unknown) => {
      this.loading.set(false);
      this.error.set(err instanceof GraphqlRequestError ? err.message : 'No se pudo cargar el detalle.');
    };

    if (this.entidad === 'clientes') {
      this.registros.buscarCliente(this.id).subscribe({
        next: (item) => {
          if (!item) return fail(new GraphqlRequestError('Cliente no encontrado.'));
          done(nombrePersona(item.persona), [
            { label: 'Documento', value: item.persona.documento },
            { label: 'Teléfono', value: item.persona.telefono || '—' },
            { label: 'Email', value: item.persona.email || '—' },
            { label: 'Dirección', value: item.persona.direccion || '—' },
            { label: 'Tipo', value: item.tipoCliente || '—' },
            { label: 'Inquilino', value: item.esInquilino ? 'Sí' : 'No' },
            { label: 'Estado', value: item.estado === false ? 'Inactivo' : 'Activo' },
          ]);
        },
        error: fail,
      });
      return;
    }

    if (this.entidad === 'funcionarios') {
      this.registros.buscarFuncionario(this.id).subscribe({
        next: (item) => {
          if (!item) return fail(new GraphqlRequestError('Funcionario no encontrado.'));
          this.usuarioLink.set(
            item.usuario
              ? { path: `/usuarios/${item.usuario.id}`, query: {}, label: `Ver usuario ${item.usuario.username}` }
              : { path: '/usuarios/nuevo', query: { funcionario: item.id_funcionario }, label: 'Agregar usuario' },
          );
          done(nombrePersona(item.persona), [
            { label: 'Documento', value: item.persona.documento },
            { label: 'Tipo', value: item.tipoContrato === 'DIARISTA' ? 'Diarista' : 'Contratado' },
            { label: 'Sector', value: item.sector || '—' },
            { label: 'Sueldo', value: item.sueldo != null ? String(item.sueldo) : '—' },
            { label: 'Ingreso', value: item.fechaIngreso || '—' },
            { label: 'Teléfono', value: item.persona.telefono || '—' },
            { label: 'Usuario', value: item.usuario?.username || 'Sin usuario' },
          ]);
        },
        error: fail,
      });
      return;
    }

    if (this.entidad === 'propietarios') {
      this.registros.buscarPropietario(this.id).subscribe({
        next: (item) => {
          if (!item) return fail(new GraphqlRequestError('Propietario no encontrado.'));
          this.usuarioLink.set(
            item.usuario
              ? { path: `/usuarios/${item.usuario.id}`, query: {}, label: `Ver usuario ${item.usuario.username}` }
              : { path: '/usuarios/nuevo', query: { propietario: item.id_propietario }, label: 'Agregar usuario' },
          );
          done(nombrePersona(item.persona), [
            { label: 'Documento', value: item.persona.documento },
            { label: 'Tipo', value: item.tipoPropietario || '—' },
            { label: 'Teléfono', value: item.persona.telefono || '—' },
            { label: 'Email', value: item.persona.email || '—' },
            { label: 'Observaciones', value: item.observaciones || '—' },
            { label: 'Usuario', value: item.usuario?.username || 'Sin usuario' },
          ]);
        },
        error: fail,
      });
      return;
    }

    if (this.entidad === 'proveedores') {
      this.registros.buscarProveedor(this.id).subscribe({
        next: (item) => {
          if (!item) return fail(new GraphqlRequestError('Proveedor no encontrado.'));
          done(item.nombre_completo || 'Proveedor', [
            { label: 'RUC', value: item.ruc },
            { label: 'Tipo', value: item.tipo_persona },
            { label: 'Teléfono', value: item.telefono || '—' },
            { label: 'Email', value: item.email || '—' },
            { label: 'Ciudad', value: item.ciudad || '—' },
            { label: 'Dirección', value: item.direccion || '—' },
            { label: 'Estado', value: item.activo === false ? 'Inactivo' : 'Activo' },
          ]);
        },
        error: fail,
      });
      return;
    }

    this.registros.buscarUsuario(this.id).subscribe({
      next: (item) => {
        if (!item) return fail(new GraphqlRequestError('Usuario no encontrado.'));
        done(item.username, [
          { label: 'Email', value: item.email || '—' },
          {
            label: 'Vinculado a',
            value: item.propietario
              ? `Propietario · ${nombrePersona(item.propietario.persona)}`
              : `Funcionario · ${nombrePersona(item.funcionario?.persona)}`,
          },
          { label: 'Estado', value: item.activo === false ? 'Inactivo' : 'Activo' },
          {
            label: 'Roles',
            value: item.roles?.map((role) => role.descripcion).filter(Boolean).join(', ') || 'Sin rol',
          },
        ]);
      },
      error: fail,
    });
  }
}
