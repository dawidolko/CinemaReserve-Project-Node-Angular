/* Knows whether this is the public demo, where a visitor enters with one click and nothing typed is saved. */
import { Injectable, inject, signal } from '@angular/core';
import { Api } from './api';

@Injectable({ providedIn: 'root' })
export class Demo {
  private api = inject(Api);
  enabled = signal(false);

  async load() {
    this.enabled.set(await this.api.get<{ enabled: boolean }>('demo').then((demo) => demo.enabled, () => false));
  }
}
