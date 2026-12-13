import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-home-page',
  imports: [RouterLink],
  templateUrl: './home-page.html',
  styleUrl: './home-page.scss',
})
export class HomePage {
  private readonly router = inject(Router);

  readonly welcomeVisible = signal(true);
  readonly welcomeLeaving = signal(false);

  constructor() {
    const bienvenida = history.state?.bienvenida === true;
    this.welcomeVisible.set(bienvenida);
    if (bienvenida) {
      window.setTimeout(() => this.welcomeLeaving.set(true), 1800);
      window.setTimeout(() => this.welcomeVisible.set(false), 2200);
      history.replaceState({ ...history.state, bienvenida: false }, '');
    }
  }

  ir(path: string): void {
    void this.router.navigateByUrl(path);
  }
}
