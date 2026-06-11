import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

export interface AiSummaryResponse {
  chatId: string;
  summary: string;
  isAiGenerated: boolean;
}

@Injectable({ providedIn: 'root' })
export class AiService {
  private readonly apiUrl = '/api/v1/ai';
  readonly isSummarizing = signal(false);

  constructor(private http: HttpClient) {}

  summarize(chatId: string): Observable<AiSummaryResponse> {
    this.isSummarizing.set(true);
    return this.http.post<AiSummaryResponse>(
      `${this.apiUrl}/summarize?chatId=${encodeURIComponent(chatId)}`, {}
    ).pipe(
      tap({
        next: () => this.isSummarizing.set(false),
        error: () => this.isSummarizing.set(false)
      })
    );
  }
}
