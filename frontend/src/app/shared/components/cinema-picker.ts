/* Choosing a cinema: a dialog with a photograph of each city. The navbar and the first screen open it through the service. */
import { ChangeDetectionStrategy, Component, ElementRef, Injectable, inject, signal, viewChild, effect } from '@angular/core';
import { TPipe } from '../../core/i18n/i18n';
import { Cinemas } from '../../core/services/cinemas';
import { IconComponent } from './icon';

@Injectable({ providedIn: 'root' })
export class CinemaPicker { asked = signal(0); open() { this.asked.update((count) => count + 1); } }

@Component({
  selector: 'app-cinema-picker',
  standalone: true,
  imports: [IconComponent, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #box class="sheet" aria-labelledby="picker-title" (click)="$event.target === box && box.close()">
      <div class="body">
        <div class="top"><h2 id="picker-title">{{ 'picker.title' | t }}</h2><button type="button" class="icon-btn" [attr.aria-label]="'picker.close' | t" (click)="box.close()"><app-icon name="close" /></button></div>
        <div class="list">
          @for (cinema of cinemas.all(); track cinema.id) {
            <button type="button" class="still" [attr.data-paper]="cinema.paper" [attr.aria-pressed]="cinema.id === cinemas.chosen()?.id" (click)="choose(cinema.slug)">
              @if (cinema.photoUrl) { <img [src]="cinema.photoUrl" alt="" loading="lazy" width="480" height="320" /> }
              <span><b>{{ cinema.city }}</b>@if (cinema.id === cinemas.chosen()?.id) { <app-icon name="check" /> }<small>{{ cinema.address }}</small></span>
            </button>
          }
        </div>
        <p class="note">{{ 'picker.note' | t }}</p>
      </div>
    </dialog>`,
  styles: [`
    .body { padding: 20px clamp(16px, 3vw, 28px) 24px; }
    .top { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 14px; }
    .list { display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; margin-bottom: 14px; }
    .list button { grid-column: span 2; border: 0; padding: 0; cursor: pointer; text-align: left; height: 210px; }
    .list button:nth-child(n + 4) { grid-column: span 3; }
    .list button > span { position: absolute; left: 0; bottom: 0; display: grid; grid-template-columns: auto auto; justify-content: start; align-items: center; column-gap: 8px; max-width: 92%; padding: 9px 14px 10px; background: var(--paper); color: var(--print); line-height: 1.2; }
    b { font: 400 1.15rem/1.1 'Special Gothic Expanded One', 'Arial Black', sans-serif; }
    small { grid-column: 1 / -1; font-size: 0.9rem; }
    @media (max-width: 799px) { .list { grid-template-columns: 1fr; } .list button, .list button:nth-child(n + 4) { grid-column: auto; height: 112px; } }
  `],
})
export class CinemaPickerComponent {
  cinemas = inject(Cinemas);
  private picker = inject(CinemaPicker);
  private box = viewChild.required<ElementRef<HTMLDialogElement>>('box');

  constructor() {
    effect(() => { if (this.picker.asked() && !this.box().nativeElement.open) this.box().nativeElement.showModal(); });
  }

  choose(slug: string) {
    this.cinemas.choose(slug);
    this.box().nativeElement.close();
  }
}
