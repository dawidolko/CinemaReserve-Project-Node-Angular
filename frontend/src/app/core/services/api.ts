/* The only way to the server. It adds the token, turns answers into promises and errors into a text in the visitor's language.
   file: A plain link would come without the token, so the file is read here and handed over to the browser. */
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import { I18n } from '../i18n/i18n';

export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string, readonly data: Record<string, unknown>) { super(message); }
}

@Injectable({ providedIn: 'root' })
export class Api {
  private http = inject(HttpClient);
  private i18n = inject(I18n);

  get<T>(path: string) { return this.ask(this.http.get<T>(`/api/${path}`)); }
  post<T>(path: string, body: unknown = {}) { return this.ask(this.http.post<T>(`/api/${path}`, body)); }
  put<T>(path: string, body: unknown = {}) { return this.ask(this.http.put<T>(`/api/${path}`, body)); }
  delete<T>(path: string) { return this.ask(this.http.delete<T>(`/api/${path}`)); }

  async file(path: string, name: string) {
    const address = URL.createObjectURL(await this.ask(this.http.get(`/api/${path}`, { responseType: 'blob' })));
    Object.assign(document.createElement('a'), { href: address, download: name }).click();
    setTimeout(() => URL.revokeObjectURL(address), 1000);
  }

  private async ask<T>(answer: Observable<T>) {
    try {
      return await firstValueFrom(answer);
    } catch (error) {
      const { status, error: body } = error as HttpErrorResponse;
      const data = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
      const code = String(data['code'] ?? (status === 0 ? 'offline' : 'server'));
      const key = `error.${code}`;
      const values = Object.fromEntries(Object.entries(data).filter(([, value]) => typeof value !== 'object')) as Record<string, string>;
      throw new ApiError(status, code, this.i18n.has(key) ? this.i18n.t(key, values) : String(data['error'] ?? this.i18n.t('error.server')), data);
    }
  }
}
