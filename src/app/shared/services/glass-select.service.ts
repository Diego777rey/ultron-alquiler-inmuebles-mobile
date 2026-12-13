import { Injectable } from '@angular/core';

interface EnhancedSelect {
  select: HTMLSelectElement;
  trigger: HTMLButtonElement;
  label: HTMLSpanElement;
  observer: MutationObserver;
}

/**
 * Reemplaza el menú nativo de todos los <select> por un desplegable glass
 * alineado con el resto de la app.
 */
@Injectable({ providedIn: 'root' })
export class GlassSelectService {
  private started = false;
  private readonly enhanced = new Map<HTMLSelectElement, EnhancedSelect>();
  private menu: HTMLDivElement | null = null;
  private open: HTMLSelectElement | null = null;
  private rootObserver: MutationObserver | null = null;

  start(): void {
    if (this.started || typeof document === 'undefined' || typeof MutationObserver === 'undefined') {
      return;
    }
    this.started = true;
    this.ensureMenu();
    this.scan(document);
    this.rootObserver = new MutationObserver(() => this.scan(document));
    this.rootObserver.observe(document.body, { childList: true, subtree: true });
    document.addEventListener('pointerdown', (event) => this.onPointerDown(event), true);
    document.addEventListener('keydown', (event) => this.onKeyDown(event));
    window.addEventListener('resize', () => this.reposition());
    window.addEventListener('scroll', () => this.reposition(), true);
  }

  private scan(root: ParentNode): void {
    root.querySelectorAll('select').forEach((node) => this.enhance(node as HTMLSelectElement));
    for (const [select, item] of this.enhanced) {
      if (!select.isConnected) {
        item.observer.disconnect();
        item.trigger.remove();
        this.enhanced.delete(select);
        if (this.open === select) {
          this.close();
        }
      }
    }
  }

  private enhance(select: HTMLSelectElement): void {
    if (this.enhanced.has(select) || select.multiple) {
      return;
    }
    const host = select.parentElement;
    if (!host) {
      return;
    }

    host.classList.add('has-glass-select');
    select.classList.add('glass-select-native');
    select.tabIndex = -1;

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'glass-select-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    if (select.id) {
      trigger.id = `${select.id}-glass`;
      const label = document.querySelector(`label[for="${CSS.escape(select.id)}"]`);
      if (label?.id) {
        trigger.setAttribute('aria-labelledby', label.id);
      } else if (label) {
        trigger.setAttribute('aria-label', label.textContent?.trim() || 'Seleccionar');
      }
    }

    const label = document.createElement('span');
    label.className = 'glass-select-value';
    const chevron = document.createElement('span');
    chevron.className = 'glass-select-chevron';
    chevron.setAttribute('aria-hidden', 'true');
    trigger.append(label, chevron);
    host.appendChild(trigger);

    const observer = new MutationObserver(() => this.sync(select));
    observer.observe(select, { childList: true, subtree: true, attributes: true, characterData: true });

    this.patchValue(select);
    select.addEventListener('change', () => this.sync(select));
    select.addEventListener('focus', () => trigger.focus());
    trigger.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (select.disabled) {
        return;
      }
      if (this.open === select) {
        this.close();
      } else {
        this.openMenu(select);
      }
    });

    this.enhanced.set(select, { select, trigger, label, observer });
    this.sync(select);
  }

  private patchValue(select: HTMLSelectElement): void {
    const proto = HTMLSelectElement.prototype;
    const valueDesc = Object.getOwnPropertyDescriptor(proto, 'value');
    const indexDesc = Object.getOwnPropertyDescriptor(proto, 'selectedIndex');
    if (valueDesc?.get && valueDesc.set) {
      Object.defineProperty(select, 'value', {
        configurable: true,
        get: () => valueDesc.get!.call(select),
        set: (next: string) => {
          valueDesc.set!.call(select, next);
          this.sync(select);
        },
      });
    }
    if (indexDesc?.get && indexDesc.set) {
      Object.defineProperty(select, 'selectedIndex', {
        configurable: true,
        get: () => indexDesc.get!.call(select),
        set: (next: number) => {
          indexDesc.set!.call(select, next);
          this.sync(select);
        },
      });
    }
  }

  private sync(select: HTMLSelectElement): void {
    const item = this.enhanced.get(select);
    if (!item) {
      return;
    }
    const selected = select.selectedOptions[0];
    const text = selected?.textContent?.trim() || 'Seleccionar';
    item.label.textContent = text;
    item.label.classList.toggle('is-placeholder', !select.value);
    item.trigger.disabled = select.disabled;
    item.trigger.classList.toggle('is-disabled', select.disabled);
    if (this.open === select) {
      this.renderOptions(select);
      this.reposition();
    }
  }

  private openMenu(select: HTMLSelectElement): void {
    this.close();
    this.open = select;
    const item = this.enhanced.get(select);
    item?.trigger.setAttribute('aria-expanded', 'true');
    item?.trigger.classList.add('is-open');
    this.renderOptions(select);
    this.menu?.classList.add('is-open');
    this.reposition();
  }

  private close(): void {
    if (!this.open) {
      this.menu?.classList.remove('is-open');
      return;
    }
    const item = this.enhanced.get(this.open);
    item?.trigger.setAttribute('aria-expanded', 'false');
    item?.trigger.classList.remove('is-open');
    this.open = null;
    this.menu?.classList.remove('is-open');
  }

  private renderOptions(select: HTMLSelectElement): void {
    const menu = this.ensureMenu();
    menu.replaceChildren();
    const options = Array.from(select.options);
    if (options.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'glass-select-empty';
      empty.textContent = 'Sin opciones';
      menu.appendChild(empty);
      return;
    }
    for (const option of options) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'glass-select-option';
      button.setAttribute('role', 'option');
      button.textContent = option.textContent?.trim() || option.value;
      button.disabled = option.disabled;
      const selected = option.selected;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-selected', selected ? 'true' : 'false');
      button.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (option.disabled) {
          return;
        }
        select.value = option.value;
        select.dispatchEvent(new Event('input', { bubbles: true }));
        select.dispatchEvent(new Event('change', { bubbles: true }));
        this.close();
        this.enhanced.get(select)?.trigger.focus();
      });
      menu.appendChild(button);
    }
  }

  private reposition(): void {
    if (!this.open || !this.menu) {
      return;
    }
    const host = this.open.parentElement ?? this.open;
    const rect = host.getBoundingClientRect();
    const menu = this.menu;
    const width = Math.max(rect.width, 12 * 16);
    menu.style.width = `${width}px`;
    menu.style.left = `${Math.min(rect.left, window.innerWidth - width - 8)}px`;
    const below = rect.bottom + 6;
    const estimated = Math.min(menu.scrollHeight || 220, 16 * 16);
    if (below + estimated > window.innerHeight - 8 && rect.top > estimated + 12) {
      menu.style.top = `${Math.max(8, rect.top - estimated - 6)}px`;
    } else {
      menu.style.top = `${below}px`;
    }
  }

  private onPointerDown(event: PointerEvent): void {
    if (!this.open) {
      return;
    }
    const target = event.target as Node | null;
    const item = this.enhanced.get(this.open);
    if (target && (this.menu?.contains(target) || item?.trigger.contains(target))) {
      return;
    }
    this.close();
  }

  private onKeyDown(event: KeyboardEvent): void {
    if (!this.open) {
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      const select = this.open;
      this.close();
      this.enhanced.get(select)?.trigger.focus();
    }
  }

  private ensureMenu(): HTMLDivElement {
    if (this.menu) {
      return this.menu;
    }
    const menu = document.createElement('div');
    menu.className = 'glass-select-menu';
    menu.setAttribute('role', 'listbox');
    document.body.appendChild(menu);
    this.menu = menu;
    return menu;
  }
}
