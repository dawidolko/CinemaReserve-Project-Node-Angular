/* Knows whether this is the public demo, where a visitor enters with one click and only bookings are saved. */
import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, map, of, tap } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class DemoService {
  private active = signal(false);
  enabled = this.active.asReadonly();

  constructor(private http: HttpClient) {}

  load() {
    return this.http.get<{ enabled: boolean }>('/api/demo').pipe(
      map((demo) => demo.enabled),
      catchError(() => of(false)),
      tap((enabled) => this.active.set(enabled))
    );
  }
}
