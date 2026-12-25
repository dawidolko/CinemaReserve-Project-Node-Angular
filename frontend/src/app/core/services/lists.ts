/*
 * What a visitor keeps: the films to watch and, for a guest, the codes of bought tickets. A signed-in customer has the
 * films on the server; a guest has both only in this browser.
 */
import { Injectable, effect, inject, signal } from '@angular/core';
import { Api } from './api';
import { Auth } from './auth';
import { recall, remember } from './storage';

@Injectable({ providedIn: 'root' })
export class Lists {
  private api = inject(Api);
  private auth = inject(Auth);
  watched = signal<number[]>([]);
  codes = signal<string[]>(recall<string[]>('tickets', []));

  constructor() {
    effect(() => { this.load(this.auth.signedIn()); });
  }

  private async load(signedIn: boolean) {
    this.watched.set(signedIn ? await this.api.get<number[]>('watchlist').catch(() => []) : recall<number[]>('films', []));
  }

  has(id: number) { return this.watched().includes(id); }

  async toggle(id: number) {
    const on = !this.has(id);
    if (this.auth.signedIn()) {
      this.watched.set(await (on ? this.api.put<number[]>(`watchlist/${id}`) : this.api.delete<number[]>(`watchlist/${id}`)));
    } else {
      this.watched.update((ids) => (on ? [...ids, id] : ids.filter((other) => other !== id)));
      remember('films', this.watched());
    }
  }

  keep(code: string) {
    this.codes.update((codes) => [code, ...codes.filter((other) => other !== code)].slice(0, 20));
    remember('tickets', this.codes());
  }

  drop(code: string) {
    this.codes.update((codes) => codes.filter((other) => other !== code));
    remember('tickets', this.codes());
  }
}
