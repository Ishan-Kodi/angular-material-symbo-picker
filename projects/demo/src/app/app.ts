import { JsonPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MaterialSymbolPicker } from 'ngx-material-symbol-picker';

@Component({
  selector: 'app-root',
  imports: [JsonPipe, MaterialSymbolPicker, ReactiveFormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly form = this.fb.group({
    name: ['Galle Bay Hotel', Validators.required],
    amenities: this.fb.array([
      this.amenity('Swimming pool', 'pool'),
      this.amenity('Free Wi-Fi', 'wifi'),
      this.amenity('Gym', null),
    ]),
  });

  protected add(): void {
    this.form.controls.amenities.push(this.amenity('', null));
  }

  private amenity(name: string, icon: string | null) {
    return this.fb.group({
      name: [name, Validators.required],
      icon: [icon, Validators.required],
    });
  }
}
