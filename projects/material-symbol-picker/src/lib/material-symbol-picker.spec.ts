import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MaterialSymbolPicker } from './material-symbol-picker';
import { HOTEL_AMENITY_SYMBOLS, SYMBOL_KEYWORDS } from './symbol-keywords';
import { SYMBOL_NAMES } from './symbol-names';
import { searchSymbols } from './symbol-search';

describe('searchSymbols', () => {
  const top = (query: string) => searchSymbols(SYMBOL_NAMES, query)[0];

  it('only refers to symbols that exist', () => {
    const used = [...HOTEL_AMENITY_SYMBOLS, ...Object.values(SYMBOL_KEYWORDS).join(' ').split(' ')];
    expect(used.filter((name) => !SYMBOL_NAMES.includes(name))).toEqual([]);
  });

  it('finds symbols by name and by everyday words', () => {
    expect(top('pool')).toBe('pool');
    expect(top('Hot Tub')).toBe('hot_tub');
    expect(top('gym')).toBe('fitness_center');
    expect(top('air conditioning')).toBe('ac_unit');
    expect(top('parking')).toBe('local_parking');
  });

  it('returns nothing for nonsense', () => {
    expect(searchSymbols(SYMBOL_NAMES, 'zzqqx')).toEqual([]);
  });
});

@Component({
  imports: [MaterialSymbolPicker, ReactiveFormsModule],
  template: `<msp-symbol-picker [formControl]="icon" />`,
})
class Host {
  icon = new FormControl<string | null>('wifi', Validators.required);
}

describe('MaterialSymbolPicker', () => {
  let fixture: ComponentFixture<Host>;
  let icon: FormControl<string | null>;
  let box: HTMLInputElement;

  const options = () =>
    [...fixture.nativeElement.querySelectorAll('[role=option]')] as HTMLButtonElement[];
  const settle = async () => {
    await import('./symbol-names');
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const type = async (text: string) => {
    box.value = text;
    box.dispatchEvent(new Event('input'));
    await settle();
  };
  const press = async (key: string) => {
    const event = new KeyboardEvent('keydown', { key, cancelable: true, bubbles: true });
    box.dispatchEvent(event);
    await settle();
    return event;
  };

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    icon = fixture.componentInstance.icon;
    await fixture.whenStable();
    box = fixture.nativeElement.querySelector('input');
  });

  it('shows the form value and follows later changes', async () => {
    expect(box.value).toBe('wifi');
    icon.setValue('spa');
    await settle();
    expect(box.value).toBe('spa');
  });

  it('writes the clicked symbol to the form', async () => {
    await type('swimming');
    options()[0].click();
    await settle();
    expect(icon.value).toBe('pool');
    expect(box.value).toBe('pool');
    expect(options()).toEqual([]);
  });

  it('picks the best match on Enter without submitting the form', async () => {
    await type('gym');
    const event = await press('Enter');
    expect(event.defaultPrevented).toBe(true);
    expect(icon.value).toBe('fitness_center');
  });

  it('discards unfinished text on blur and marks the control touched', async () => {
    await type('poo');
    box.dispatchEvent(new Event('blur'));
    await settle();
    expect(icon.value).toBe('wifi');
    expect(box.value).toBe('wifi');
    expect(icon.touched).toBe(true);
  });

  it('keeps the value on Escape', async () => {
    await type('');
    await press('Escape');
    expect(icon.value).toBe('wifi');
    expect(box.value).toBe('wifi');
  });

  it('clears to null, which fails required validation', async () => {
    fixture.nativeElement.querySelector('.clear').click();
    await settle();
    expect(icon.value).toBeNull();
    expect(icon.invalid).toBe(true);
  });

  it('cannot be opened while disabled', async () => {
    icon.disable();
    await settle();
    expect(box.disabled).toBe(true);
    box.click();
    await settle();
    expect(options()).toEqual([]);
  });

  it('follows the field when the page or a container scrolls', async () => {
    const field = fixture.nativeElement.querySelector('.field') as HTMLElement;
    let bottom = 100;
    field.getBoundingClientRect = () => new DOMRect(10, bottom - 40, 300, 40);
    box.click();
    await settle();
    const panel = fixture.nativeElement.querySelector('.panel') as HTMLElement;
    expect(panel.style.top).toBe('104px');

    bottom = 60;
    document.dispatchEvent(new Event('scroll'));
    expect(panel.style.top).toBe('64px');

    bottom = 80;
    fixture.nativeElement.dispatchEvent(new Event('scroll'));
    expect(panel.style.top).toBe('84px');
  });
});
