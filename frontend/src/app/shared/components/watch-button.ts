/* Puts a film on the list of films to watch, or takes it off. */
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { TPipe } from '../../core/i18n/i18n';
import { Lists } from '../../core/services/lists';
import { IconComponent } from './icon';

@Component({
  selector: 'app-watch',
  standalone: true,
  imports: [IconComponent, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" [class]="'btn ' + look()" [attr.aria-pressed]="on()" [attr.aria-label]="(on() ? 'watch.remove_name' : 'watch.add_name') | t: { film: name() }" (click)="lists.toggle(id())">
      <app-icon [name]="on() ? 'bookmarked' : 'bookmark'" [size]="20" />{{ (on() ? 'watch.on' : 'watch.off') | t }}
    </button>`,
})
export class WatchButtonComponent {
  lists = inject(Lists);
  id = input.required<number>();
  name = input('');
  look = input('btn-line');
  on = computed(() => this.lists.has(this.id()));
}
