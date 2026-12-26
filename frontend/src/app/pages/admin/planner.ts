/*
 * The programme of a day as a timeline, hall by hall. A block is the adverts, the film and the cleaning after it. The
 * form shows its showing on the timeline while it is filled in and says at once when the hall is busy; the server
 * checks the same rule again (backend/src/lib/programme.js).
 */
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ClockPipe, I18n, PickPipe, TPipe } from '../../core/i18n/i18n';
import { Api, ApiError } from '../../core/services/api';
import { Auth } from '../../core/services/auth';
import { Cinemas } from '../../core/services/cinemas';
import { Film } from '../../core/types';
import { ask } from '../../shared/components/confirm';
import { DateComponent } from '../../shared/components/date-picker';
import { IconComponent } from '../../shared/components/icon';
import { SelectComponent } from '../../shared/components/select';

interface Block { id: number; startTime: string; endTime: string; freeFrom: string; format: string; version: string; price: number; seats: number; free: number; movie: Film }
interface Lane { id: number; name: string; formats: string; large: boolean; screenings: Block[] }
interface Plan { date: string; ads: number; cleaning: number; halls: Lane[] }

const FROM = 8;
const TO = 26;
const MINUTES = (TO - FROM) * 60;

@Component({
  selector: 'app-admin-planner',
  standalone: true,
  imports: [FormsModule, DateComponent, IconComponent, SelectComponent, ClockPipe, PickPipe, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="head"><h1 class="panel-title">{{ 'panel.planner' | t }}</h1><p>{{ 'planner.text' | t: { ads: plan()?.ads ?? 10, cleaning: plan()?.cleaning ?? 15 } }}</p></div>
    <div class="tools">
      <div class="field"><label for="cinema">{{ 'panel.cinema' | t }}</label><app-select inputId="cinema" [label]="'panel.cinema' | t" [options]="places()" [ngModel]="cinema()" (ngModelChange)="cinema.set($event)" /></div>
      <div class="field"><label for="date">{{ 'panel.day' | t }}</label><app-date inputId="date" [label]="'panel.day' | t" [ngModel]="date()" (ngModelChange)="date.set($event)" /></div>
      <div class="chips"><button type="button" class="btn btn-line" (click)="step(-1)"><app-icon name="left" [size]="20" />{{ 'planner.before' | t }}</button><button type="button" class="btn btn-line" (click)="step(1)">{{ 'planner.after' | t }}<app-icon name="right" [size]="20" /></button></div>
    </div>
    @if (error() && !hall()) { <p class="alert mt-4" role="alert">{{ error() }}</p> }
    @if (note()) { <p class="alert ok mt-4" role="status">{{ note() }}</p> }

    <div class="scroll-x frame" tabindex="0" role="region" [attr.aria-label]="'panel.planner' | t">
      <div class="lanes">
        <div class="hours" aria-hidden="true">@for (hour of hours; track hour) { <span [style.left.%]="(hour - 8) / 18 * 100">{{ hour % 24 }}:00</span> }</div>
        @for (lane of plan()?.halls ?? []; track lane.id) {
          <section>
            <h2>{{ lane.name }}<small>{{ lane.formats.replace(',', ', ') }}</small></h2>
            <div class="lane" (click)="add($event, lane)">
              @for (block of lane.screenings; track block.id) {
                <button type="button" class="block" [class.on]="id() === block.id" [style.left.%]="at(block.startTime)" [style.width.%]="at(block.freeFrom) - at(block.startTime)" [attr.aria-label]="name(block)" (click)="edit($event, lane, block)">
                  <img [src]="block.movie.stillUrl" alt="" loading="lazy" /><span class="words"><b>{{ block.startTime | clock }}</b><span>{{ block.movie | pick: 'title' }}</span></span><i [style.width.%]="(block.seats - block.free) / (block.seats || 1) * 100"></i>
                </button>
              }
              @if (hall() === lane.id && ghost(); as ghost) { <span class="ghost" [class.bad]="busyWith().length" [style.left.%]="ghost.left" [style.width.%]="ghost.width"></span> }
            </div>
          </section>
        }
      </div>
    </div>
    <div class="under"><button type="button" class="btn btn-main" (click)="fresh()"><app-icon name="plus" [size]="20" />{{ 'planner.add' | t }}</button><p class="note">{{ 'planner.hint' | t }}</p></div>

    @if (hall()) {
      <form class="editor" aria-labelledby="edit-title" (ngSubmit)="save()">
        <h2 id="edit-title" tabindex="-1">{{ (id() ? 'planner.change' : 'planner.add') | t }}</h2>
        <div class="grid">
          <div class="field wide"><label for="film">{{ 'panel.film' | t }}</label><app-select inputId="film" name="film" [label]="'panel.film' | t" [options]="filmOptions()" [ngModel]="film()" (ngModelChange)="film.set($event); suit()" /></div>
          <div class="field"><label for="hall">{{ 'panel.hall' | t }}</label><app-select inputId="hall" name="hall" [label]="'panel.hall' | t" [options]="hallOptions()" [ngModel]="hall()" (ngModelChange)="hall.set($event); suit()" /></div>
          <div class="field"><label for="time">{{ 'planner.start' | t }}</label><app-select inputId="time" name="time" [label]="'planner.start' | t" [options]="times" [ngModel]="time()" (ngModelChange)="time.set($event)" /></div>
          <div class="field"><label for="format">{{ 'panel.format' | t }}</label><app-select inputId="format" name="format" [label]="'panel.format' | t" [options]="formatOptions()" [ngModel]="format()" (ngModelChange)="format.set($event)" /></div>
          <div class="field"><label for="version">{{ 'panel.version' | t }}</label><app-select inputId="version" name="version" [label]="'panel.version' | t" [options]="versionOptions()" [ngModel]="version()" (ngModelChange)="version.set($event)" /></div>
          <div class="field"><label for="price">{{ 'planner.price' | t }}</label><input class="input" type="number" id="price" name="price" min="1" max="500" step="0.5" required [ngModel]="price()" (ngModelChange)="price.set($event)" /></div>
        </div>
        @if (busyWith().length) { <p class="alert" role="alert">{{ 'planner.busy' | t: { films: busyNames() } }}</p> } @else { <p class="alert ok" role="status">{{ 'planner.fits' | t }}</p> }
        @if (error()) { <p class="alert" role="alert">{{ error() }}</p> }
        @if (auth.look()) { <p class="note">{{ 'panel.look' | t }}</p> }
        <div class="chips">
          <button type="submit" class="btn btn-main" [disabled]="auth.look() || saving() || busyWith().length > 0">{{ 'state.save' | t }}</button>
          @if (id()) { <button type="button" class="btn btn-line" [disabled]="auth.look() || saving()" (click)="remove()">{{ 'panel.delete' | t }}</button> }
          <button type="button" class="btn btn-line" (click)="shut()">{{ 'panel.close' | t }}</button>
        </div>
      </form>
    }`,
  styles: [`
    .tools { display: flex; flex-wrap: wrap; gap: 14px; align-items: end; .field { width: 230px; } }
    .frame { margin-top: 20px; border-top: 2px solid var(--ink); }
    .lanes { min-width: 1180px; padding-left: 128px; position: relative; }
    .hours { position: relative; height: 30px; color: var(--soft); font-size: 0.88rem; font-variant-numeric: tabular-nums; span { position: absolute; top: 5px; transform: translateX(-50%); } }
    section { position: relative; border-top: 1px solid var(--line); }
    section h2 { position: absolute; left: -128px; top: 14px; width: 120px; font: 600 1rem/1.2 'Special Gothic Variable', Arial, sans-serif; letter-spacing: 0; small { display: block; font-weight: 400; color: var(--soft); font-size: 0.88rem; } }
    .lane { position: relative; height: 78px; cursor: copy; background: repeating-linear-gradient(90deg, var(--line) 0 1px, transparent 1px calc(100% / 18)); }
    .block { position: absolute; top: 5px; bottom: 5px; padding: 0; border: 0; border-right: 3px solid var(--ground); overflow: hidden; background: #22231f; color: #fff; cursor: pointer; text-align: left; }
    .block img { width: 100%; height: 100%; object-fit: cover; opacity: 0.55; }
    .block .words { position: absolute; inset: 0; padding: 5px 3px 5px 6px; font-size: 0.85rem; line-height: 1.2; background: rgba(20, 21, 18, 0.45); b { display: block; font-size: 0.98rem; font-variant-numeric: tabular-nums; } span { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; } }
    .block i { position: absolute; left: 0; bottom: 0; height: 5px; background: var(--paper); }
    .block.on { outline: 3px solid var(--ink); outline-offset: 1px; z-index: 2; }
    .block:focus-visible { z-index: 3; }
    .ghost { position: absolute; z-index: 2; top: 2px; bottom: 2px; border: 3px dashed var(--ink); background: color-mix(in srgb, var(--paper) 45%, transparent); pointer-events: none; &.bad { border-color: var(--bad); background: color-mix(in srgb, var(--bad) 25%, transparent); } }
    .under { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 20px; margin-top: 18px; }
    .editor { margin-top: 28px; padding: 22px 24px 24px; background: var(--raise); display: grid; gap: 16px; max-width: 980px; --line: var(--edge); h2 { font-size: 1.4rem; outline: none; } }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px 18px; .wide { grid-column: span 1; } }
    .alert { background: var(--ground); }
    @media (max-width: 799px) { .grid { grid-template-columns: 1fr 1fr; .wide { grid-column: 1 / -1; } } .tools .field { width: 100%; } }
  `],
})
export class AdminPlannerComponent {
  auth = inject(Auth);
  private i18n = inject(I18n);
  private api = inject(Api);
  private network = inject(Cinemas);
  hours = Array.from({ length: TO - FROM }, (_, i) => FROM + i);
  times = Array.from({ length: ((24 - FROM) * 60) / 5 }, (_, i) => { const at = FROM * 60 + i * 5; const label = `${String(Math.floor(at / 60)).padStart(2, '0')}:${String(at % 60).padStart(2, '0')}`; return { value: label, label }; });
  plan = signal<Plan | null>(null);
  films = signal<Film[]>([]);
  cinema = signal(this.network.chosen()?.id ?? 1);
  date = signal(this.i18n.dayOf(new Date()));
  id = signal(0);
  hall = signal(0);
  film = signal(0);
  time = signal('18:00');
  price = signal(25);
  format = signal('2D');
  version = signal('');
  error = signal('');
  note = signal('');
  saving = signal(false);

  places = computed(() => this.network.all().map((cinema) => ({ value: cinema.id, label: cinema.name })));
  filmOptions = computed(() => this.films().map((film) => ({ value: film.id, label: this.i18n.pick(film, 'title'), hint: this.i18n.length(film.duration) })));
  hallOptions = computed(() => (this.plan()?.halls ?? []).map((hall) => ({ value: hall.id, label: hall.name })));
  private movie = computed(() => this.films().find((film) => film.id === this.film()));
  private lane = computed(() => this.plan()?.halls.find((hall) => hall.id === this.hall()));
  formatOptions = computed(() => (this.lane()?.formats ?? '2D').split(',').filter((format) => (this.movie()?.formats ?? '2D').includes(format)).map((value) => ({ value, label: value })));
  versionOptions = computed(() => (this.movie()?.versions ?? 'original').split(',').map((value) => ({ value, label: this.i18n.t(`version.${value}`) })));

  /* Minutes since the start of the timeline. */
  private minute(value: string) {
    const [hour, minute] = this.i18n.time(value).split(':').map(Number);
    return (hour < FROM - 2 ? hour + 24 : hour) * 60 + minute - FROM * 60;
  }
  at(value: string) { return (this.minute(value) / MINUTES) * 100; }

  private span = computed(() => {
    const [hour, minute] = this.time().split(':').map(Number);
    const start = (hour - FROM) * 60 + minute;
    return { start, end: start + (this.movie()?.duration ?? 0) + (this.plan()?.ads ?? 0) + (this.plan()?.cleaning ?? 0) };
  });
  ghost = computed(() => (this.movie() ? { left: (this.span().start / MINUTES) * 100, width: ((this.span().end - this.span().start) / MINUTES) * 100 } : null));
  busyWith = computed(() => (this.lane()?.screenings ?? []).filter((block) => block.id !== this.id() && this.minute(block.startTime) < this.span().end && this.minute(block.freeFrom) > this.span().start));
  busyNames = computed(() => this.busyWith().map((block) => `${this.i18n.pick(block.movie, 'title')} (${this.i18n.time(block.startTime)})`).join(', '));

  constructor() {
    this.api.get<Film[]>('movies').then((films) => this.films.set(films.sort((a, b) => this.i18n.pick(a, 'title').localeCompare(this.i18n.pick(b, 'title')))), () => {});
    effect(() => { const [cinema, date] = [this.cinema(), this.date()]; untracked(() => { this.shut(); this.load(cinema, date); }); });
  }

  private async load(cinema = this.cinema(), date = this.date()) {
    try { this.plan.set(await this.api.get<Plan>(`admin/planner?cinemaId=${cinema}&date=${date}`)); } catch (error) { this.error.set((error as ApiError).message); }
  }

  step(days: number) { this.date.set(new Date(Date.parse(this.date()) + days * 86400000).toISOString().slice(0, 10)); }
  name(block: Block) { return this.i18n.t('planner.block', { film: this.i18n.pick(block.movie, 'title'), start: this.i18n.time(block.startTime), end: this.i18n.time(block.freeFrom), sold: block.seats - block.free, seats: block.seats }); }

  edit(event: Event, lane: Lane, block: Block) {
    event.stopPropagation();
    this.show(lane.id, { id: block.id, film: block.movie.id, time: this.i18n.time(block.startTime), price: block.price / 100, format: block.format, version: block.version });
  }
  /* A click on an empty place starts a showing there, on the last five minutes. */
  add(event: MouseEvent, lane: Lane) {
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const minute = Math.max(0, Math.floor((((event.clientX - box.left) / box.width) * MINUTES) / 5) * 5) + FROM * 60;
    this.show(lane.id, { time: `${String(Math.min(23, Math.floor(minute / 60))).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}` });
  }
  fresh() { const first = this.plan()?.halls[0]; if (first) this.show(first.id, {}); }

  private show(hall: number, { id = 0, film = this.film() || this.films()[0]?.id || 0, time = this.time(), price = this.price(), format = '', version = '' }) {
    this.id.set(id);
    this.hall.set(hall);
    this.film.set(film);
    this.time.set(time);
    this.price.set(price);
    this.format.set(format);
    this.version.set(version);
    this.error.set('');
    this.note.set('');
    this.suit();
    setTimeout(() => document.getElementById('edit-title')?.focus());
  }
  shut() { this.hall.set(0); this.id.set(0); this.error.set(''); }

  /* Another film or hall may not know the chosen format or version. */
  suit() {
    if (!this.formatOptions().some((option) => option.value === this.format())) this.format.set(this.formatOptions()[0]?.value ?? '2D');
    if (!this.versionOptions().some((option) => option.value === this.version())) this.version.set(this.versionOptions()[0].value);
  }

  /* The hour is that of the cinema. The offset of Warsaw on that day is read from the formatter, so summer time fits. */
  private moment() {
    const guess = new Date(`${this.date()}T${this.time()}:00Z`);
    const shown = new Date(`${this.i18n.dayOf(guess)}T${this.i18n.time(guess)}:00Z`);
    return new Date(2 * guess.getTime() - shown.getTime()).toISOString();
  }

  private async work(action: () => Promise<unknown>, note: string) {
    this.saving.set(true);
    this.error.set('');
    try {
      await action();
      this.shut();
      this.note.set(this.i18n.t(note));
      await this.load();
    } catch (error) { this.error.set((error as ApiError).message); }
    this.saving.set(false);
  }

  save() {
    const body = { movieId: this.film(), hallId: this.hall(), startTime: this.moment(), price: Number(this.price()), format: this.format(), version: this.version() };
    this.work(() => (this.id() ? this.api.put(`screenings/${this.id()}`, body) : this.api.post('screenings', body)), 'state.saved');
  }

  async remove() {
    if (!await ask({ title: this.i18n.t('planner.delete_title'), text: this.i18n.t('panel.delete_text'), yes: this.i18n.t('panel.delete'), no: this.i18n.t('panel.keep') })) return;
    this.work(() => this.api.delete(`screenings/${this.id()}`), 'planner.deleted');
  }
}
