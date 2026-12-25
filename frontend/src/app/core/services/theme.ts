/* Light or dark. public/boot.js sets it before the first paint; without a choice the page follows the system. */
import { Injectable, signal } from '@angular/core';
import { remember } from './storage';

type Mode = 'light' | 'dark';

@Injectable({ providedIn: 'root' })
export class Theme {
  mode = signal<Mode>(document.documentElement.dataset['theme'] === 'dark' ? 'dark' : 'light');

  toggle() {
    const mode = this.mode() === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset['theme'] = mode;
    remember('theme', mode);
    this.mode.set(mode);
  }
}
