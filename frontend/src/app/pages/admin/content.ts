/* The texts of the home page and the footer, each in both languages side by side. */
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { I18n, TPipe } from '../../core/i18n/i18n';
import { Api, ApiError } from '../../core/services/api';
import { Auth } from '../../core/services/auth';

@Component({
  selector: 'app-admin-content',
  standalone: true,
  imports: [FormsModule, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="head"><h1 class="panel-title">{{ 'panel.content' | t }}</h1><p>{{ 'panel.content_text' | t }}</p></div>
    @if (error()) { <p class="alert mb-4" role="alert">{{ error() }}</p> }
    @if (auth.look()) { <p class="note mb-4">{{ 'panel.look' | t }}</p> }
    @for (key of keys(); track key) {
      <form (ngSubmit)="save(key)">
        <h2>{{ name(key) }}</h2>
        <div class="field"><label [for]="key + '_pl'">{{ 'panel.polish' | t }}</label><textarea class="input" rows="2" [id]="key + '_pl'" [name]="key + '_pl'" [(ngModel)]="texts[key + '_pl']"></textarea></div>
        <div class="field"><label [for]="key">{{ 'panel.english' | t }}</label><textarea class="input" rows="2" [id]="key" [name]="key" [(ngModel)]="texts[key]"></textarea></div>
        <div class="end"><button type="submit" class="btn btn-main btn-small" [disabled]="auth.look() || busy()">{{ 'state.save' | t }}</button>@if (saved() === key) { <span role="status">{{ 'state.saved' | t }}</span> }</div>
      </form>
    }`,
  styles: ['form { display: grid; grid-template-columns: 200px 1fr 1fr auto; gap: 10px 22px; align-items: start; padding: 18px 0; border-top: 1px solid var(--line); } h2 { font: 600 1.05rem/1.3 "Special Gothic Variable", Arial, sans-serif; letter-spacing: 0; } .end { display: grid; gap: 6px; padding-top: 28px; } @media (max-width: 1199px) { form { grid-template-columns: 1fr; } .end { padding-top: 0; justify-self: start; } }'],
})
export class AdminContentComponent {
  auth = inject(Auth);
  private api = inject(Api);
  private i18n = inject(I18n);
  texts: Record<string, string> = {};
  private all = signal<string[]>([]);
  keys = computed(() => this.all().filter((key) => !key.endsWith('_pl')));
  busy = signal(false);
  saved = signal('');
  error = signal('');

  constructor() {
    this.api.get<Record<string, string>>('content').then((texts) => { this.texts = texts; this.all.set(Object.keys(texts)); }, (error: ApiError) => this.error.set(error.message));
  }

  name(key: string) { return this.i18n.has(`content.${key}`) ? this.i18n.t(`content.${key}`) : key; }

  async save(key: string) {
    this.busy.set(true);
    this.error.set('');
    this.saved.set('');
    try {
      for (const one of [key, `${key}_pl`]) if (this.texts[one]) await this.api.put(`content/${one}`, { content: this.texts[one] });
      this.saved.set(key);
    } catch (error) { this.error.set((error as ApiError).message); }
    this.busy.set(false);
  }
}
