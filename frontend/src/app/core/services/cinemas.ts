/* The cinemas of the network and the one the visitor chose. The choice is remembered and gives the page its paper colour. */
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Cinema } from '../types';
import { Api } from './api';
import { recall, remember } from './storage';

@Injectable({ providedIn: 'root' })
export class Cinemas {
  private api = inject(Api);
  private slug = signal(recall('cinema', ''));

  all = signal<Cinema[]>([]);
  chosen = computed<Cinema | null>(() => this.all().find((cinema) => cinema.slug === this.slug()) ?? this.all()[0] ?? null);
  picked = computed(() => this.all().some((cinema) => cinema.slug === this.slug()));

  constructor() {
    effect(() => {
      const paper = this.chosen()?.paper;
      if (paper) document.documentElement.dataset['paper'] = paper;
    });
  }

  async load() { this.all.set(await this.api.get<Cinema[]>('cinemas').catch(() => [])); }

  choose(slug: string) {
    this.slug.set(slug);
    remember('cinema', slug);
  }
}
