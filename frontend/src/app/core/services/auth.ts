/* The signed-in customer. In the demo `look` marks a visitor who may read the panel but change nothing. */
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { User } from '../types';
import { Api } from './api';
import { forget, recall, remember } from './storage';

interface Entry { token: string; user: User }

@Injectable({ providedIn: 'root' })
export class Auth {
  private api = inject(Api);
  private router = inject(Router);
  private current = signal<User | null>(recall<string>('token', '') ? recall<User | null>('user', null) : null);

  user = this.current.asReadonly();
  signedIn = computed(() => !!this.current());
  look = computed(() => !!this.current()?.look);
  panel = computed(() => this.current()?.role === 'admin' || this.look());

  async register(data: { email: string; password: string; firstName: string; lastName: string }) { this.enter(await this.api.post<Entry>('auth/register', data)); }
  async login(data: { email: string; password: string }) { this.enter(await this.api.post<Entry>('auth/login', data)); }
  async demoLogin() { this.enter(await this.api.post<Entry>('demo/login')); }
  async demoPanel() { this.enter(await this.api.post<Entry>('demo/panel')); }

  async save(data: Record<string, string>) {
    const user = await this.api.put<User>('auth/profile', data);
    remember('user', user);
    this.current.set(user);
  }

  logout(next = '/') {
    forget('token');
    forget('user');
    this.current.set(null);
    this.router.navigateByUrl(next);
  }

  private enter({ token, user }: Entry) {
    remember('token', token);
    remember('user', user);
    this.current.set(user);
  }
}
