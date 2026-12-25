import { Component } from '@angular/core';
import { RouterOutlet, Router } from '@angular/router';
import { NavbarComponent } from './shared/components/navbar/navbar.component';
import { FooterComponent } from './shared/components/footer/footer.component';
import { DemoService } from './core/services/demo.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent, FooterComponent],
  template: `
    <a href="#main-content" class="skip-link" (click)="skip($event, main)">Skip to content</a>
    @if (!isAdminRoute()) {
      <app-navbar />
    }
    @if (demo.enabled()) {
      <p class="bg-bg-surface-light text-cinema-text text-[0.85rem] text-center px-4 py-2 border-b border-border-dark">
        This is a demo. All data is made up and resets every night. Do not enter real data.
        @if (isAdminRoute()) { Changes in the admin panel are switched off. }
      </p>
    }
    <main #main id="main-content" tabindex="-1" class="min-h-[calc(100vh-68px)] outline-none">
      <router-outlet />
    </main>
    @if (!isAdminRoute()) {
      <app-footer />
    }
  `,
  styles: [],
})
export class AppComponent {
  constructor(private router: Router, public demo: DemoService) {}

  isAdminRoute(): boolean {
    return this.router.url.startsWith('/admin');
  }

  /* A plain #main-content link would go through <base href="/"> and leave the page. */
  skip(event: Event, main: HTMLElement) {
    event.preventDefault();
    main.focus();
    main.scrollIntoView();
  }
}
