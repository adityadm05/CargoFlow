import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
@Injectable({ providedIn: 'root' })
export class Api {
  private http = inject(HttpClient);
  private base = '/api';
  async configure() {
    const c = await firstValueFrom(this.http.get<{ apiUrl: string }>('/config.json'));
    this.base = c.apiUrl.replace(/\/$/, '');
  }
  get<T>(path: string, params: Record<string, string | number | boolean | null | undefined> = {}) {
    let query = new HttpParams();
    for (const [k, v] of Object.entries(params))
      if (v !== null && v !== undefined && v !== '') query = query.set(k, String(v));
    return firstValueFrom(this.http.get<T>(`${this.base}/${path}`, { params: query }));
  }
  post<T = void>(path: string, body: unknown = {}) {
    return firstValueFrom(this.http.post<T>(`${this.base}/${path}`, body));
  }
  put<T = void>(path: string, body: unknown) {
    return firstValueFrom(this.http.put<T>(`${this.base}/${path}`, body));
  }
}
export function errorMessage(e: unknown): string {
  if (e instanceof HttpErrorResponse) {
    if (e.status === 0)
      return 'Cannot reach CargoFlow API. Check the API service and runtime configuration.';
    const errors = e.error?.errors;
    if (errors) return Object.values(errors).flat().join(' ');
    return e.error?.detail || e.error?.title || 'The request failed. Please try again.';
  }
  return e instanceof Error ? e.message : 'Something went wrong. Please try again.';
}
@Injectable({ providedIn: 'root' })
export class Toasts {
  messages = signal<{ id: number; text: string; error: boolean }[]>([]);
  show(text: string, error = false) {
    const id = Date.now();
    this.messages.update((m) => [...m, { id, text, error }]);
    setTimeout(() => this.dismiss(id), 6000);
  }
  dismiss(id: number) {
    this.messages.update((m) => m.filter((x) => x.id !== id));
  }
}
