import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-mobile-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './mobile-layout.html',
  styleUrl: './mobile-layout.scss',
  host: {
    '(document:click)': 'onDocumentClick($event)',
  },
})
export class MobileLayout {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly username = this.auth.currentUsername;
  readonly menuOpen = signal(false);
  readonly createOpen = signal(false);

  onDocumentClick(event: MouseEvent): void {
    if (!this.menuOpen()) {
      return;
    }
    const target = event.target;
    if (target instanceof Element && target.closest('.user-menu')) {
      return;
    }
    this.menuOpen.set(false);
  }

  toggleMenu(event: Event): void {
    event.stopPropagation();
    this.menuOpen.update((open) => !open);
  }

  logout(event?: Event): void {
    event?.preventDefault();
    event?.stopPropagation();
    this.menuOpen.set(false);
    this.auth.logout();
  }

  openCreate(): void {
    this.createOpen.set(true);
  }

  closeCreate(): void {
    this.createOpen.set(false);
  }

  goCreate(path: string): void {
    this.createOpen.set(false);
    void this.router.navigateByUrl(path);
  }

  initials(): string {
    const name = this.username().trim();
    if (!name) {
      return 'U';
    }
    return name.slice(0, 2).toUpperCase();
  }
}
