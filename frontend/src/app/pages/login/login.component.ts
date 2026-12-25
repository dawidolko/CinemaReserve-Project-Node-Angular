import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { DemoService } from '../../core/services/demo.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="flex min-h-[calc(100vh-68px)]">
      <div class="flex-1 flex items-center justify-center border-r border-border-dark max-md:hidden"
           style="background: linear-gradient(135deg, var(--bg-surface) 0%, #1a0a0c 100%)">
        <div class="text-center text-primary">
          <svg class="w-20 h-20 mx-auto mb-6" viewBox="0 0 80 80" fill="none"><circle cx="40" cy="40" r="36" stroke="currentColor" stroke-width="2"/><circle cx="40" cy="40" r="12" fill="currentColor"/><circle cx="40" cy="12" r="4" fill="currentColor"/><circle cx="40" cy="68" r="4" fill="currentColor"/><circle cx="12" cy="40" r="4" fill="currentColor"/><circle cx="68" cy="40" r="4" fill="currentColor"/></svg>
          <h2 class="text-3xl text-cinema-text">Cinema<span class="text-primary">Reserve</span></h2>
          <p class="text-text-muted mt-2">Your premium cinema booking experience</p>
        </div>
      </div>
      <div class="flex-1 flex items-center justify-center p-10">
        <div class="w-full max-w-[400px]">
          <h1 class="text-[1.8rem] font-bold mb-2">Welcome Back</h1>
          <p class="text-text-secondary mb-8">Sign in to your account</p>
          @if (demo.enabled()) {
            <div class="mb-8 pb-8 border-b border-border-dark">
              <p class="text-text-secondary mb-4">The demo has no sign-up. Enter with one click as a sample customer.</p>
              <button type="button" class="btn btn-primary btn-lg w-full" (click)="enterDemo()" [disabled]="loading">Enter the demo account</button>
            </div>
          }
          <form (ngSubmit)="onSubmit()">
            <div class="form-group">
              <label for="email">Email</label>
              <input type="email" id="email" [(ngModel)]="email" name="email" placeholder="your&#64;email.com" required />
            </div>
            <div class="form-group">
              <label for="password">Password</label>
              <input type="password" id="password" [(ngModel)]="password" name="password" placeholder="Enter your password" required />
            </div>
            @if (error) {
              <div role="alert" class="bg-error/10 text-error px-4 py-2.5 rounded-cinema mb-4 text-[0.85rem] text-center">{{ error }}</div>
            }
            <button type="submit" class="btn btn-lg w-full" [class]="demo.enabled() ? 'btn-outline' : 'btn-primary'" [disabled]="loading">
              {{ loading ? 'Signing in...' : 'Sign In' }}
            </button>
          </form>
          @if (!demo.enabled()) {
            <p class="text-center text-text-secondary mt-6 text-[0.9rem]">
              Don't have an account? <a routerLink="/register" class="text-primary font-medium hover:underline">Create one</a>
            </p>
          }
        </div>
      </div>
    </div>
  `,
  styles: [],
})
export class LoginComponent {
  email = '';
  password = '';
  error = '';
  loading = false;

  constructor(private authService: AuthService, private router: Router, public demo: DemoService) {}

  enterDemo() {
    this.finish(this.authService.demoLogin());
  }

  onSubmit() {
    this.finish(this.authService.login({ email: this.email, password: this.password }));
  }

  private finish(attempt: Observable<unknown>) {
    this.loading = true;
    this.error = '';
    attempt.subscribe({
      next: () => this.router.navigate(['/']),
      error: (err) => { this.error = err.error?.error || 'Login failed.'; this.loading = false; },
    });
  }
}
