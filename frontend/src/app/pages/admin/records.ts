/*
 * What the lists of the panel share: reading the records, the form in a dialog, saving, deleting and the messages. A page
 * names its address in the API and its fields, and draws its own table.
 * read: The form edits a flat copy; a page may turn values into what the API takes.
 */
import { Directive, computed, inject, signal } from '@angular/core';
import { I18n } from '../../core/i18n/i18n';
import { Api, ApiError } from '../../core/services/api';
import { Auth } from '../../core/services/auth';
import { ask } from '../../shared/components/confirm';
import { Field } from './record-form';

@Directive()
export abstract class Records<T extends { id: number }> {
  protected api = inject(Api);
  protected i18n = inject(I18n);
  look = inject(Auth).look;
  abstract path: string;
  abstract fields: Field[];
  protected list = '';
  rows = signal<T[]>([]);
  loaded = signal(false);
  editing = signal<Partial<T> | null>(null);
  saved = signal(false);
  busy = signal(false);
  error = signal('');
  search = signal('');
  shown = computed(() => {
    const words = this.search().trim().toLowerCase();
    return words ? this.rows().filter((row) => this.words(row).toLowerCase().includes(words)) : this.rows();
  });

  words(row: T) { return Object.values(row).filter((value) => typeof value === 'string').join(' '); }
  abstract name(row: Partial<T>): string;
  read(row: Partial<T>): Record<string, unknown> { return { ...row }; }
  write(values: Record<string, unknown>): Record<string, unknown> { return values; }

  async load() {
    try { this.rows.set(await this.api.get<T[]>(this.list || this.path)); } catch (error) { this.error.set((error as ApiError).message); }
    this.loaded.set(true);
  }

  open(row: Partial<T>) {
    this.error.set('');
    this.saved.set(false);
    this.editing.set(row);
  }

  async save(values: Record<string, unknown>) {
    const { id } = this.editing()!;
    await this.work(async () => {
      await (id ? this.api.put(`${this.path}/${id}`, this.write(values)) : this.api.post(this.path, this.write(values)));
      this.editing.set(null);
      this.saved.set(true);
    });
  }

  async remove(row: T) {
    if (!await ask({ title: this.i18n.t('panel.delete_title', { name: this.name(row) }), text: this.i18n.t('panel.delete_text'), yes: this.i18n.t('panel.delete'), no: this.i18n.t('panel.keep') })) return;
    await this.work(() => this.api.delete(`${this.path}/${row.id}`));
  }

  protected async work(action: () => Promise<unknown>) {
    this.busy.set(true);
    this.error.set('');
    try {
      await action();
      await this.load();
    } catch (error) { this.error.set((error as ApiError).message); }
    this.busy.set(false);
  }
}
