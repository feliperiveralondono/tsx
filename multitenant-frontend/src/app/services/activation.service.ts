import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface ActivationResult {
  success: boolean;
  message?: string;
}

@Injectable({ providedIn: 'root' })
export class ActivationService {
  private readonly apiUrl = '/api/v1/users';

  constructor(private http: HttpClient) {}

  activate(token: string, password: string): Observable<void> {
    return this.http.patch<void>(this.apiUrl + '/activate', { token, password });
  }
}
