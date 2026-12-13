import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { startWith } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { normalizeLoginCredentials } from '../../../core/auth/auth.models';
import { UppercaseDirective } from '../../../shared/directives/uppercase.directive';
import { ConfiguracionService } from '../../../shared/services/configuracion.service';
import { resolveBackendLabel } from '../../../config/api.config';
import { CanalMobile, InstanciaMobile } from '../../../shared/models/configuracion-sistema.model';

@Component({
  selector: 'app-pantalla-login',
  imports: [ReactiveFormsModule, UppercaseDirective],
  templateUrl: './pantalla-login.html',
  styleUrl: './pantalla-login.scss',
})
export class PantallaLogin implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly configuracion = inject(ConfiguracionService);

  readonly instanciasProduccion = this.configuracion.instanciasProduccion;

  readonly loginForm = this.fb.group({
    username: ['', [Validators.required]],
    password: ['', [Validators.required]],
  });

  readonly configForm = this.fb.group({
    canal: [this.configuracion.configuracion().canal as CanalMobile, [Validators.required]],
    instancia: [
      this.configuracion.configuracion().instancia as InstanciaMobile,
      [Validators.required],
    ],
  });

  private readonly canalValue = toSignal(
    this.configForm.controls.canal.valueChanges.pipe(startWith(this.configForm.controls.canal.value)),
    { initialValue: this.configForm.controls.canal.value },
  );

  readonly showInstanciaSelect = computed(() => this.canalValue() === 'produccion');

  readonly isPasswordVisible = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly isSubmitting = signal(false);
  readonly showConfig = signal(false);
  readonly configSavedHint = signal(false);

  ngOnInit(): void {
    this.authService.clearSession();
  }

  togglePasswordVisibility(): void {
    this.isPasswordVisible.update((value) => !value);
  }

  openConfig(): void {
    const current = this.configuracion.configuracion();
    this.configForm.setValue({
      canal: current.canal,
      instancia: current.instancia,
    });
    this.configSavedHint.set(false);
    this.showConfig.set(true);
  }

  closeConfig(): void {
    this.showConfig.set(false);
  }

  onCanalChange(): void {
    const canal = this.configForm.controls.canal.value;
    if (canal === 'desarrollo') {
      this.configForm.controls.instancia.setValue('desarrollo');
      return;
    }
    this.configForm.controls.instancia.setValue('alquileres');
  }

  saveConfig(): void {
    if (this.configForm.invalid) {
      this.configForm.markAllAsTouched();
      return;
    }

    const raw = this.configForm.getRawValue();
    this.configuracion.save({
      canal: raw.canal,
      instancia: raw.instancia,
    });
    this.configSavedHint.set(true);
    this.errorMessage.set(null);

    window.setTimeout(() => {
      this.showConfig.set(false);
      this.configSavedHint.set(false);
    }, 700);
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    const credentials = normalizeLoginCredentials(this.loginForm.getRawValue());
    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    this.authService.login(credentials).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        void this.router.navigate(['/home'], { state: { bienvenida: true } });
      },
      error: (err: unknown) => {
        this.isSubmitting.set(false);
        this.errorMessage.set(this.resolveLoginError(err));
      },
    });
  }

  connectionHint(): string {
    const cfg = this.configuracion.configuracion();
    if (cfg.canal === 'produccion') {
      return `Producción · ${resolveBackendLabel()}`;
    }
    return `Desarrollo · ${resolveBackendLabel()}`;
  }

  private resolveLoginError(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 0) {
        return `No hay conexión con ${resolveBackendLabel()}. Revisá el canal en configuración.`;
      }
      if (err.status === 401 || err.status === 403) {
        return 'Usuario o contraseña incorrectos.';
      }
    }
    return 'No se pudo iniciar sesión. Intentá de nuevo.';
  }
}
