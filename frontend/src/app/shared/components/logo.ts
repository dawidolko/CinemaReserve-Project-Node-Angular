/* The mark: the film reel of the project on a piece of ticket paper, with the name beside it. */
import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-logo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg width="38" height="34" viewBox="0 0 38 34" aria-hidden="true" focusable="false">
      <path d="M2 0h34a2 2 0 0 1 2 2v9a6 6 0 0 0 0 12v9a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-9a6 6 0 0 0 0-12V2a2 2 0 0 1 2-2z" fill="var(--paper)"/>
      <circle cx="19" cy="17" r="10.5" fill="var(--print)"/>
      <g fill="var(--paper)"><circle cx="19" cy="17" r="2.2"/><circle cx="19" cy="10.8" r="2"/><circle cx="19" cy="23.2" r="2"/><circle cx="12.8" cy="17" r="2"/><circle cx="25.2" cy="17" r="2"/></g>
    </svg>
    <span>CinemaReserve</span>`,
  styles: [`
    :host { display: inline-flex; align-items: center; gap: 10px; font-family: 'Special Gothic Expanded One', 'Arial Black', sans-serif; font-size: 1.08rem; line-height: 1; }
    svg { flex: none; }
  `],
})
export class LogoComponent {}
