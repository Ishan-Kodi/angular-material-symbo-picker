# ngx-material-symbol-picker

A compact, searchable [Material Symbols](https://fonts.google.com/icons) field for Angular forms.
It is the height of a normal input (40px); results open in a small popup. The value is the symbol
name as a string (for example `pool`), ready to store in a database.

- Searches 3,927 symbols by name and by everyday hotel words ("gym", "aircon", "breakfast")
- Works with reactive forms, `ngModel` and `[(value)]`, including `required` and `disabled`
- Keyboard: type, arrow keys, Enter to pick, Escape to cancel
- The popup is not clipped by dialogs or scroll areas
- Needs only Angular; the icon list loads (about 16 kB) when a picker is first opened

## Install

```sh
npm install ngx-material-symbol-picker
```

Works with Angular 21 and later.

Load the font in `index.html`, if the app does not already:

```html
<link
  rel="stylesheet"
  href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined&display=block"
/>
```

The picker needs the complete font, so do not add an `icon_names` filter to this link.

## Use it

```ts
import { MaterialSymbolPicker } from 'ngx-material-symbol-picker';

// in the component
imports: [ReactiveFormsModule, MaterialSymbolPicker];

amenity = this.fb.group({
  name: ['', Validators.required],
  icon: this.fb.control<string | null>(null, Validators.required),
});
```

```html
<msp-symbol-picker formControlName="icon" />
```

Show a saved icon anywhere:

```html
<span class="material-symbols-outlined" aria-hidden="true" translate="no">{{ amenity.icon }}</span>
```

On the API side, allow only `^[a-z0-9_]+$`. The longest current name is 43 characters.

| Input         | Default         | Purpose                                           |
| ------------- | --------------- | ------------------------------------------------- |
| `value`       | `null`          | Selected name; two-way with `[(value)]`           |
| `placeholder` | `Search icon`   | Text shown when empty                             |
| `ariaLabel`   | `Icon`          | Name read by screen readers                       |
| `inputId`     | generated       | Set it to match a `<label for>`                   |
| `appearance`  | `outlined`      | `outlined`, `rounded` or `sharp`; match your font |
| `suggestions` | hotel amenities | Names listed first before the user types          |
| `disabled`    | `false`         | For use without a form control                    |

Theme it with `--msp-primary`, `--msp-surface`, `--msp-text`, `--msp-muted`, `--msp-border`,
`--msp-error`, `--msp-radius` and `--msp-height`. Angular Material theme colours apply automatically.

The suggestions default to common hotel amenities. Pass your own list, or `[suggestions]="[]"` for
plain alphabetical order.

## Development

```sh
npm install
npm start             # demo "Add hotel" form at http://localhost:4200
npm test
npm run build         # library, in dist/material-symbol-picker
npm run update-icons  # refresh the list; run `npm i -D material-symbols@latest` first
```

Search words live in `symbol-keywords.ts`.

### Contribute

Changes reach `main` through a pull request with at least one approval. Each pull request runs the
tests and builds.

### Publish

Raise `version` in `projects/material-symbol-picker/package.json` in a pull request. When it is
merged, the [publish workflow](.github/workflows/publish.yml) tests, builds and publishes it to npm.

## License

MIT. Icon names come from Google's Material Symbols (Apache License 2.0).
