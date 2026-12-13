import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';

export const PAGE_SIZES = [25, 50, 100] as const;
export type PageSize = (typeof PAGE_SIZES)[number];
export const DEFAULT_PAGE_SIZE: PageSize = 25;

@Component({
  selector: 'app-list-pager',
  imports: [FormsModule],
  template: `
    <div class="pager">
      <label class="pager-size">
        <span>Mostrar</span>
        <select [ngModel]="size()" (ngModelChange)="onSize($event)" aria-label="Cantidad por página">
          @for (option of sizes; track option) {
            <option [ngValue]="option">{{ option }}</option>
          }
        </select>
      </label>
      <div class="pager-nav">
        <button type="button" class="btn-ghost" (click)="pageChange.emit(page() - 1)" [disabled]="page() === 0">
          Anterior
        </button>
        <span>Página {{ page() + 1 }} de {{ totalPages() }}</span>
        <button type="button" class="btn-ghost" (click)="pageChange.emit(page() + 1)" [disabled]="last()">
          Siguiente
        </button>
      </div>
    </div>
  `,
  styles: `
    :host {
      display: block;
      order: 1;
    }

    .pager {
      display: flex;
      flex-direction: column;
      gap: 0.55rem;
      margin: 0.8rem 0;
      color: var(--text-secondary);
      font-size: 0.88rem;
    }

    .pager-size {
      display: flex;
      align-items: center;
      gap: 0.55rem;
    }

    .pager-size select {
      min-height: 2.4rem;
      padding: 0 0.8rem;
      border-radius: var(--radius-pill);
      border: 1px solid var(--glass-border-soft);
      background: rgba(255, 255, 255, 0.08);
      color: var(--text-primary);
      font: inherit;
    }

    .pager-nav {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.6rem;
    }
  `,
})
export class ListPager {
  readonly sizes = PAGE_SIZES;
  readonly page = input(0);
  readonly size = input<PageSize>(DEFAULT_PAGE_SIZE);
  readonly totalPages = input(1);
  readonly last = input(true);
  readonly pageChange = output<number>();
  readonly sizeChange = output<PageSize>();

  onSize(value: number | string): void {
    const size = Number(value);
    if (size === 25 || size === 50 || size === 100) {
      this.sizeChange.emit(size);
    }
  }
}
