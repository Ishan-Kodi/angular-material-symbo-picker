import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  effect,
  forwardRef,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { HOTEL_AMENITY_SYMBOLS } from './symbol-keywords';
import { searchSymbols } from './symbol-search';

const PAGE_SIZE = 120;
const PANEL_MIN_WIDTH = 256;
const GAP = 4;

let nextId = 0;

/**
 * Compact, searchable Material Symbols field. The value is the symbol name
 * (for example `pool`), or `null` when nothing is selected.
 */
@Component({
  selector: 'msp-symbol-picker',
  templateUrl: './material-symbol-picker.html',
  styleUrl: './material-symbol-picker.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => MaterialSymbolPicker),
      multi: true,
    },
  ],
})
export class MaterialSymbolPicker implements ControlValueAccessor {
  /** Selected symbol name. Works with `[(value)]` as well as Angular forms. */
  readonly value = model<string | null>(null);
  readonly placeholder = input('Search icon');
  readonly ariaLabel = input('Icon');
  /** Set this to match a `<label for>`. */
  readonly inputId = input(`msp-${nextId++}`);
  /** Must match the Material Symbols font the app loads. */
  readonly appearance = input<'outlined' | 'rounded' | 'sharp'>('outlined');
  /** Symbols listed first while the search box is empty. */
  readonly suggestions = input<readonly string[]>(HOTEL_AMENITY_SYMBOLS);
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly open = signal(false);
  /** Text typed since the panel opened; null means "show the current value". */
  protected readonly typed = signal<string | null>(null);
  protected readonly activeIndex = signal(-1);
  protected readonly loadFailed = signal(false);
  private readonly names = signal<readonly string[] | null>(null);
  private readonly limit = signal(PAGE_SIZE);
  private readonly formDisabled = signal(false);

  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly fontClass = computed(() => `material-symbols-${this.appearance()}`);
  protected readonly text = computed(() => this.typed() ?? this.value() ?? '');
  protected readonly loading = computed(() => this.names() === null && !this.loadFailed());
  protected readonly results = computed(() => {
    const names = this.names();
    if (!names) return [];
    const query = this.typed()?.trim();
    return query ? searchSymbols(names, query) : [...new Set([...this.suggestions(), ...names])];
  });
  protected readonly visible = computed(() => this.results().slice(0, this.limit()));
  protected readonly activeName = computed<string | undefined>(
    () => this.results()[this.activeIndex()],
  );

  private readonly field = viewChild.required<ElementRef<HTMLElement>>('field');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly grid = viewChild<ElementRef<HTMLElement>>('grid');

  private onChange: (value: string | null) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    // The popover top layer keeps the panel from being clipped by dialogs and scroll areas.
    effect((onCleanup) => {
      const panel = this.panel()?.nativeElement;
      if (!panel) return;
      panel.showPopover?.();
      this.place();

      // Scroll events do not bubble, so capture is needed to follow any scrolling ancestor.
      const place = () => this.place();
      document.addEventListener('scroll', place, { capture: true, passive: true });
      window.addEventListener('resize', place);
      onCleanup(() => {
        document.removeEventListener('scroll', place, { capture: true });
        window.removeEventListener('resize', place);
      });
    });
  }

  writeValue(value: string | null): void {
    this.value.set(value || null);
    this.typed.set(null);
  }

  registerOnChange(fn: (value: string | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
    if (disabled) this.close();
  }

  protected show(): void {
    if (this.open() || this.isDisabled()) return;
    this.resetList(-1);
    this.open.set(true);
    void this.loadNames();
  }

  protected onInput(text: string): void {
    this.show();
    this.typed.set(text);
    // Highlight the best match so Enter picks it.
    this.resetList(text.trim() ? 0 : -1);
  }

  protected onBlur(): void {
    // Emptying the box clears the value; any other unfinished text is discarded.
    if (this.typed()?.trim() === '') this.commit(null);
    this.close();
    this.onTouched();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!this.open()) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        this.show();
      }
      return;
    }
    const index = this.activeIndex();
    switch (event.key) {
      case 'ArrowDown':
        this.move(index < 0 ? 0 : index + this.columns());
        break;
      case 'ArrowUp':
        this.move(index - this.columns());
        break;
      case 'ArrowRight':
        if (index < 0) return;
        this.move(index + 1);
        break;
      case 'ArrowLeft':
        if (index < 0) return;
        this.move(index - 1);
        break;
      case 'Enter': {
        // While the panel is open, Enter must never submit the surrounding form.
        const name = this.activeName();
        if (name) this.pick(name);
        break;
      }
      case 'Escape':
        // Keeps a surrounding dialog open.
        event.stopPropagation();
        this.close();
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  protected pick(name: string): void {
    this.commit(name);
    this.close();
  }

  protected clear(): void {
    this.commit(null);
    this.typed.set(null);
    this.resetList(-1);
  }

  protected onGridScroll(grid: HTMLElement): void {
    const nearEnd = grid.scrollTop + grid.clientHeight > grid.scrollHeight - 80;
    if (nearEnd && this.limit() < this.results().length) this.limit.update((n) => n + PAGE_SIZE);
  }

  private place(): void {
    const panel = this.panel()?.nativeElement;
    if (!panel) return;
    const field = this.field().nativeElement.getBoundingClientRect();
    const width = Math.min(Math.max(field.width, PANEL_MIN_WIDTH), innerWidth - 2 * GAP);
    panel.style.width = `${width}px`;
    const below = innerHeight - field.bottom - GAP;
    const flip = below < panel.offsetHeight && field.top > below;
    const left = Math.max(GAP, Math.min(field.left, innerWidth - width - GAP));
    panel.style.left = `${left}px`;
    // Anchoring the bottom edge when flipped keeps the panel attached as results shrink.
    panel.style.top = flip ? 'auto' : `${field.bottom + GAP}px`;
    panel.style.bottom = flip ? `${innerHeight - field.top + GAP}px` : 'auto';
  }

  private commit(value: string | null): void {
    if (value === this.value()) return;
    this.value.set(value);
    this.onChange(value);
  }

  private close(): void {
    this.open.set(false);
    this.typed.set(null);
  }

  private resetList(activeIndex: number): void {
    this.limit.set(PAGE_SIZE);
    this.activeIndex.set(activeIndex);
    const grid = this.grid()?.nativeElement;
    if (grid) grid.scrollTop = 0;
  }

  private move(index: number): void {
    const last = this.results().length - 1;
    if (last < 0) return;
    const next = Math.max(0, Math.min(index, last));
    if (next >= this.limit()) this.limit.update((n) => n + PAGE_SIZE);
    this.activeIndex.set(next);
    requestAnimationFrame(() =>
      this.grid()?.nativeElement.children[next]?.scrollIntoView?.({ block: 'nearest' }),
    );
  }

  private columns(): number {
    const grid = this.grid()?.nativeElement;
    return grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : 1;
  }

  /** The list is a separate lazy chunk, so it costs nothing until a picker is opened. */
  private async loadNames(): Promise<void> {
    if (this.names()) return;
    this.loadFailed.set(false);
    try {
      this.names.set((await import('./symbol-names')).SYMBOL_NAMES);
    } catch {
      this.loadFailed.set(true);
    }
  }
}
