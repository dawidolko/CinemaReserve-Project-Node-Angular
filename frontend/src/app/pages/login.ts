/* Signing in. The public demo offers one click as the sample customer and a look at the panel; its form is for the owner. */
import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TPipe } from '../core/i18n/i18n';
import { ApiError } from '../core/services/api';
import { Auth } from '../core/services/auth';
import { Demo } from '../core/services/demo';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page section wrap">
      <div class="still photo"><img src="/media/photos/audience.webp?v=1" alt="" width="1280" height="960" /></div>
      <div class="side">
        <h1>{{ (demo.enabled() ? 'login.title_demo' : 'login.title') | t }}</h1>
        @if (error()) { <p class="alert" role="alert">{{ error() }}</p> }
        @if (demo.enabled()) {
          <p>{{ 'login.demo_text' | t }}</p>
          <button type="button" class="btn btn-main" [disabled]="busy()" (click)="enter('demo')">{{ 'login.demo' | t }}</button>
          <p>{{ 'login.panel_text' | t }}</p>
          <button type="button" class="btn btn-line" [disabled]="busy()" (click)="enter('panel')">{{ 'login.panel' | t }}</button>
        }
        @if (!demo.enabled() || form()) {
          <form (ngSubmit)="enter('form')">
            <div class="field"><label for="email">{{ 'account.email' | t }}</label><input class="input" type="email" id="email" name="email" autocomplete="email" required [(ngModel)]="email" /></div>
            <div class="field"><label for="password">{{ 'account.password' | t }}</label><input class="input" type="password" id="password" name="password" autocomplete="current-password" required [(ngModel)]="password" /></div>
            <button type="submit" class="btn btn-main" [disabled]="busy()">{{ 'nav.login' | t }}</button>
          </form>
        } @else { <button type="button" class="link plain" (click)="form.set(true)">{{ 'login.owner' | t }}</button> }
        @if (!demo.enabled()) { <p>{{ 'login.new' | t }} <a class="link" routerLink="/register">{{ 'register.title' | t }}</a></p> }
        <p class="note">{{ 'login.guest' | t }}</p>
      </div>
    </div>`,
  styles: [`
    .wrap { display: grid; grid-template-columns: 1.15fr 1fr; gap: 28px clamp(28px, 6vw, 90px); align-items: center; }
    .photo { aspect-ratio: 4 / 3.3; }
    .side { display: grid; gap: 14px; justify-items: start; max-width: 460px; h1 { font-size: clamp(1.8rem, 1.2rem + 2vw, 2.9rem); } .btn-main, .btn-line { min-width: 260px; } }
    form { display: grid; gap: 14px; width: 100%; }
    .plain { background: none; border: 0; padding: 0; min-height: 40px; }
    @media (max-width: 899px) { .wrap { grid-template-columns: 1fr; } .photo { aspect-ratio: 16 / 8; } .side { max-width: none; } }
  `],
})
export class LoginComponent {
  next = input<string>();
  auth = inject(Auth);
  demo = inject(Demo);
  private router = inject(Router);
  email = '';
  password = '';
  form = signal(false);
  busy = signal(false);
  error = signal('');

  async enter(way: 'demo' | 'panel' | 'form') {
    this.busy.set(true);
    this.error.set('');
    try {
      if (way === 'demo') await this.auth.demoLogin();
      else if (way === 'panel') await this.auth.demoPanel();
      else await this.auth.login({ email: this.email, password: this.password });
      const wanted = this.next() ?? '';
      const fallback = way === 'panel' || (way === 'form' && this.auth.panel()) ? '/admin' : '/my-tickets';
      /* Only addresses of this site, and never the panel for a customer who may not see it. */
      const own = /^\/(?![/\\])/.test(wanted) && (this.auth.panel() || !wanted.startsWith('/admin'));
      await this.router.navigateByUrl(own ? wanted : fallback);
    } catch (error) { this.error.set((error as ApiError).message); }
    this.busy.set(false);
  }
}
