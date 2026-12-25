/* A form drawn from a list of fields, in a dialog. In the read-only panel of the demo it opens but cannot be saved. */
import { ChangeDetectionStrategy, Component, ElementRef, OnInit, afterNextRender, inject, input, output, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TPipe } from '../../core/i18n/i18n';
import { Auth } from '../../core/services/auth';
import { DateComponent } from '../../shared/components/date-picker';
import { Option, SelectComponent } from '../../shared/components/select';

export interface Field { name: string; label: string; type?: 'text' | 'area' | 'number' | 'money' | 'select' | 'check' | 'date' | 'picture'; options?: Option[]; required?: boolean; wide?: boolean; min?: number; max?: number }

@Component({
  selector: 'app-record-form',
  standalone: true,
  imports: [FormsModule, DateComponent, SelectComponent, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #box class="sheet" aria-labelledby="record-title" (cancel)="close.emit()">
      <form (ngSubmit)="submit()">
        <h2 id="record-title">{{ title() }}</h2>
        @if (error()) { <p class="alert" role="alert">{{ error() }}</p> }
        @if (auth.look()) { <p class="alert ok">{{ 'panel.look' | t }}</p> }
        <div class="grid">
          @for (field of fields(); track field.name) {
            @let id = 'field-' + field.name;
            @if (field.type === 'check') { <label class="check wide"><input type="checkbox" [name]="field.name" [(ngModel)]="data[field.name]" />{{ field.label | t }}</label> }
            @else {
              <div class="field" [class.wide]="field.wide || field.type === 'area' || field.type === 'picture'">
                <label [for]="id">{{ field.label | t }}</label>
                @switch (field.type) {
                  @case ('area') { <textarea class="input" [id]="id" [name]="field.name" rows="3" [required]="!!field.required" [(ngModel)]="data[field.name]"></textarea> }
                  @case ('select') { <app-select [inputId]="id" [label]="field.label | t" [name]="field.name" [options]="field.options ?? []" [(ngModel)]="data[field.name]" /> }
                  @case ('date') { <app-date [inputId]="id" [label]="field.label | t" [name]="field.name" [optional]="!field.required" [(ngModel)]="data[field.name]" /> }
                  @case ('number') { <input class="input" type="number" [id]="id" [name]="field.name" [min]="field.min ?? 0" [max]="field.max ?? 100000" [required]="!!field.required" [(ngModel)]="data[field.name]" /> }
                  @case ('money') { <input class="input" type="number" step="0.01" min="1" max="500" [id]="id" [name]="field.name" [required]="!!field.required" [(ngModel)]="data[field.name]" /> }
                  @case ('picture') { <div class="picture"><input class="input" [id]="id" [name]="field.name" [(ngModel)]="data[field.name]" />@if (data[field.name]) { <img [src]="data[field.name]" alt="" /> }</div> }
                  @default { <input class="input" [id]="id" [name]="field.name" [required]="!!field.required" [(ngModel)]="data[field.name]" /> }
                }
              </div>
            }
          }
        </div>
        <div class="chips"><button type="submit" class="btn btn-main" [disabled]="busy() || auth.look()">{{ 'state.save' | t }}</button><button type="button" class="btn btn-line" (click)="close.emit()">{{ 'panel.close' | t }}</button></div>
      </form>
    </dialog>`,
  styles: [`
    dialog { width: min(94vw, 760px); overflow: auto; }
    form { display: grid; gap: 18px; padding: 26px 28px 28px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 18px; }
    .wide { grid-column: 1 / -1; }
    .picture { display: grid; grid-template-columns: 1fr auto; gap: 12px; align-items: start; img { height: 92px; max-width: 160px; object-fit: cover; } }
    @media (max-width: 559px) { .grid { grid-template-columns: 1fr; } form { padding: 20px 18px; } }
  `],
})
export class RecordFormComponent implements OnInit {
  auth = inject(Auth);
  title = input.required<string>();
  fields = input.required<Field[]>();
  value = input.required<Record<string, unknown>>();
  error = input('');
  busy = input(false);
  save = output<Record<string, unknown>>();
  close = output<void>();
  private box = viewChild.required<ElementRef<HTMLDialogElement>>('box');
  /* The type of each value follows from its field. */
  data: Record<string, any> = {};

  constructor() {
    afterNextRender(() => {
      this.box().nativeElement.showModal();
    });
  }

  ngOnInit() { this.data = { ...this.value() }; }
  submit() { this.save.emit({ ...this.data }); }
}
