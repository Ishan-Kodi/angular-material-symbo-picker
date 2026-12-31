import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  it('renders a picker per amenity', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('msp-symbol-picker').length).toBe(3);
  });
});
