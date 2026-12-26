/* Plays the clip of a film in a dialog. Nothing is loaded before it opens and the picture stops when it closes.
   embed: An administrator may give a film a YouTube address outside the demo; only that player is let into a
   frame. */
import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { PickPipe, TPipe } from '../../core/i18n/i18n';
import { Film } from '../../core/types';
import { IconComponent } from './icon';

@Component({
  selector: 'app-player',
  standalone: true,
  imports: [IconComponent, PickPipe, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #box class="sheet" [attr.aria-label]="film() ? ('player.name' | t: { film: (film() | pick: 'title') }) : null" (close)="film.set(null)" (click)="$event.target === box && box.close()">
      @if (film(); as shown) {
        <div class="top"><strong>{{ shown | pick: 'title' }}</strong><button type="button" class="icon-btn" [attr.aria-label]="'player.close' | t" (click)="box.close()"><app-icon name="close" /></button></div>
        @if (embed()) {
          <iframe [src]="embed()" [title]="shown | pick: 'title'" allow="fullscreen" allowfullscreen></iframe>
        } @else {
          <video [src]="shown.trailerUrl" [poster]="shown.stillUrl" controls autoplay playsinline preload="metadata"></video>
          @if (silent()) { <p class="note">{{ 'player.silent' | t }}</p> }
        }
      }
    </dialog>`,
  styles: [`
    .top { display: flex; align-items: center; justify-content: space-between; padding: 6px 6px 6px 18px; }
    .note { padding: 10px 18px 12px; }
    video, iframe { width: 100%; aspect-ratio: 16 / 9; max-height: 80dvh; border: 0; background: #000; }
  `],
})
export class PlayerComponent {
  private sanitizer = inject(DomSanitizer);
  private box = viewChild.required<ElementRef<HTMLDialogElement>>('box');
  film = signal<Film | null>(null);
  silent = computed(() => this.film()?.trailerUrl?.includes('/clip-silent.') ?? false);
  embed = computed(() => {
    const address = this.film()?.trailerUrl ?? '';
    return /^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]+$/.test(address) ? this.sanitizer.bypassSecurityTrustResourceUrl(address) : null;
  });

  play(film: Film) {
    this.film.set(film);
    this.box().nativeElement.showModal();
  }
}
