/* A new account. The public demo has none, its address leads to the login page (core/guards/demo.guard.ts). */
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TPipe } from '../core/i18n/i18n';
import { ApiError } from '../core/services/api';
import { Auth } from '../core/services/auth';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule, RouterLink, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page section">
      <form (ngSubmit)="save()">
        <h1>{{ 'register.title' | t }}</h1>
        <p>{{ 'register.text' | t }}</p>
        @if (error()) { <p class="alert" role="alert">{{ error() }}</p> }
        <div class="pair">
          <div class="field"><label for="firstName">{{ 'account.first_name' | t }}</label><input class="input" id="firstName" name="firstName" autocomplete="given-name" required [(ngModel)]="data.firstName" /></div>
          <div class="field"><label for="lastName">{{ 'account.last_name' | t }}</label><input class="input" id="lastName" name="lastName" autocomplete="family-name" required [(ngModel)]="data.lastName" /></div>
        </div>
        <div class="field"><label for="email">{{ 'account.email' | t }}</label><input class="input" type="email" id="email" name="email" autocomplete="email" required [(ngModel)]="data.email" /></div>
        <div class="field"><label for="password">{{ 'account.password' | t }}</label><input class="input" type="password" id="password" name="password" autocomplete="new-password" minlength="6" aria-describedby="password-note" required [(ngModel)]="data.password" /><span id="password-note" class="note">{{ 'account.password_note' | t }}</span></div>
        <button type="submit" class="btn btn-main" [disabled]="busy()">{{ 'register.save' | t }}</button>
        <p>{{ 'register.known' | t }} <a class="link" routerLink="/login">{{ 'nav.login' | t }}</a></p>
      </form>
    </div>`,
  styles: ['form { display: grid; gap: 16px; max-width: 560px; } .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; } @media (max-width: 499px) { .pair { grid-template-columns: 1fr; } }'],
})
export class RegisterComponent {
  private auth = inject(Auth);
  private router = inject(Router);
  data = { firstName: '', lastName: '', email: '', password: '' };
  busy = signal(false);
  error = signal('');

  async save() {
    this.busy.set(true);
    this.error.set('');
    try {
      await this.auth.register(this.data);
      await this.router.navigateByUrl('/my-tickets');
    } catch (error) { this.error.set((error as ApiError).message); }
    this.busy.set(false);
  }
}
