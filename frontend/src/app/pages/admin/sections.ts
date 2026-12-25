/* The order of the sections on the home page and which of them are shown. */
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { I18n, TPipe } from '../../core/i18n/i18n';
import { Api, ApiError } from '../../core/services/api';
import { Auth } from '../../core/services/auth';
import { Section } from '../../core/types';
import { IconComponent } from '../../shared/components/icon';

@Component({
  selector: 'app-admin-sections',
  standalone: true,
  imports: [FormsModule, IconComponent, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="head"><h1 class="panel-title">{{ 'panel.sections' | t }}</h1><button type="button" class="btn btn-main btn-small" [disabled]="auth.look() || busy()" (click)="save()">{{ 'panel.save_order' | t }}</button></div>
    <p class="mb-4">{{ (auth.look() ? 'panel.look' : 'panel.sections_text') | t }}</p>
    @if (error()) { <p class="alert mb-4" role="alert">{{ error() }}</p> }
    @if (saved()) { <p class="alert ok mb-4" role="status">{{ 'state.saved' | t }}</p> }
    <ol>
      @for (section of sections(); track section.id; let i = $index) {
        <li [class.text-soft]="!section.isVisible"><b class="nums">{{ i + 1 }}</b><span>{{ name(section) }}</span>
          <label class="check"><input type="checkbox" [checked]="section.isVisible" (change)="toggle(i)" />{{ 'panel.visible' | t }}</label>
          <span class="moves"><button type="button" class="icon-btn" [disabled]="i === 0" [attr.aria-label]="'panel.move_up' | t: { name: name(section) }" (click)="move(i, -1)"><app-icon name="up" /></button><button type="button" class="icon-btn" [disabled]="i === sections().length - 1" [attr.aria-label]="'panel.move_down' | t: { name: name(section) }" (click)="move(i, 1)"><app-icon name="down" /></button></span></li>
      }
    </ol>`,
  styles: ['ol { list-style: none; margin: 0; padding: 0; max-width: 760px; border-top: 2px solid var(--ink); } li { display: grid; grid-template-columns: 34px 1fr auto auto; align-items: center; gap: 14px; min-height: 58px; border-bottom: 1px solid var(--line); } .moves { display: flex; } @media (max-width: 499px) { li { grid-template-columns: 22px 1fr auto; } .check { grid-column: 2; } .moves { grid-row: 1; grid-column: 3; } }'],
})
export class AdminSectionsComponent {
  auth = inject(Auth);
  private api = inject(Api);
  private i18n = inject(I18n);
  sections = signal<Section[]>([]);
  busy = signal(false);
  saved = signal(false);
  error = signal('');

  constructor() { this.api.get<Section[]>('content/sections').then((sections) => this.sections.set(sections), (error: ApiError) => this.error.set(error.message)); }

  name(section: Section) { return this.i18n.has(`section.${section.sectionKey}`) ? this.i18n.t(`section.${section.sectionKey}`) : section.title; }
  toggle(index: number) { this.sections.update((all) => all.map((section, i) => (i === index ? { ...section, isVisible: !section.isVisible } : section))); }
  move(index: number, step: number) {
    this.sections.update((all) => {
      const next = [...all];
      [next[index], next[index + step]] = [next[index + step], next[index]];
      return next;
    });
  }

  async save() {
    this.busy.set(true);
    this.saved.set(false);
    this.error.set('');
    try {
      this.sections.set(await this.api.put<Section[]>('content/sections', this.sections().map(({ id, isVisible }, index) => ({ id, isVisible, position: index + 1 }))));
      this.saved.set(true);
    } catch (error) { this.error.set((error as ApiError).message); }
    this.busy.set(false);
  }
}
