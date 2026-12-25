/* The data of the account. In the demo the form only shows them, because nothing typed there may be stored. */
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TPipe } from '../core/i18n/i18n';
import { ApiError } from '../core/services/api';
import { Auth } from '../core/services/auth';
import { Demo } from '../core/services/demo';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [FormsModule, RouterLink, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page section">
      <form (ngSubmit)="save()">
        <div class="top">@if (data.avatarUrl) { <img [src]="data.avatarUrl" alt="" width="72" height="72" /> }<h1>{{ 'profile.title' | t }}</h1></div>
        @if (demo.enabled()) { <p class="alert ok">{{ 'profile.demo' | t }}</p> }
        @if (error()) { <p class="alert" role="alert">{{ error() }}</p> }
        @if (saved()) { <p class="alert ok" role="status">{{ 'state.saved' | t }}</p> }
        <div class="pair">
          <div class="field"><label for="firstName">{{ 'account.first_name' | t }}</label><input class="input" id="firstName" name="firstName" autocomplete="given-name" required [readonly]="demo.enabled()" [(ngModel)]="data.firstName" /></div>
          <div class="field"><label for="lastName">{{ 'account.last_name' | t }}</label><input class="input" id="lastName" name="lastName" autocomplete="family-name" required [readonly]="demo.enabled()" [(ngModel)]="data.lastName" /></div>
        </div>
        <div class="field"><label for="email">{{ 'account.email' | t }}</label><input class="input" type="email" id="email" name="email" autocomplete="email" required [readonly]="demo.enabled()" [(ngModel)]="data.email" /></div>
        @if (!demo.enabled()) {
          <div class="field"><label for="avatarUrl">{{ 'account.picture' | t }}</label><input class="input" type="url" id="avatarUrl" name="avatarUrl" [(ngModel)]="data.avatarUrl" /></div>
          <div class="field"><label for="password">{{ 'account.new_password' | t }}</label><input class="input" type="password" id="password" name="password" autocomplete="new-password" minlength="6" aria-describedby="password-note" [(ngModel)]="data.password" /><span id="password-note" class="note">{{ 'account.keep_password' | t }}</span></div>
          <button type="submit" class="btn btn-main" [disabled]="busy()">{{ 'state.save' | t }}</button>
        }
      </form>
      <div class="chips mt-7"><a class="btn btn-line" routerLink="/my-tickets">{{ 'nav.tickets' | t }}</a><a class="btn btn-line" routerLink="/watchlist">{{ 'nav.watchlist' | t }}</a><button type="button" class="btn btn-line" (click)="auth.logout()">{{ 'nav.logout' | t }}</button></div>
    </div>`,
  styles: ['form { display: grid; gap: 16px; max-width: 620px; } .top { display: flex; align-items: center; gap: 18px; } .top img { width: 72px; height: 72px; object-fit: cover; border-radius: 50%; } .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; } .input[readonly] { background: var(--raise); border-color: transparent; } @media (max-width: 499px) { .pair { grid-template-columns: 1fr; } }'],
})
export class ProfileComponent {
  auth = inject(Auth);
  demo = inject(Demo);
  private user = this.auth.user();
  data = { firstName: this.user?.firstName ?? '', lastName: this.user?.lastName ?? '', email: this.user?.email ?? '', avatarUrl: this.user?.avatarUrl ?? '', password: '' };
  busy = signal(false);
  saved = signal(false);
  error = signal('');

  async save() {
    this.busy.set(true);
    this.saved.set(false);
    this.error.set('');
    try {
      const { password, ...rest } = this.data;
      await this.auth.save({ ...rest, ...(password && { password }) });
      this.data.password = '';
      this.saved.set(true);
    } catch (error) { this.error.set((error as ApiError).message); }
    this.busy.set(false);
  }
}
