import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-survey',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="min-h-screen flex items-center justify-center p-4" style="background:linear-gradient(135deg, transparent 0%, var(--surface-card) 100%);">
      <div class="w-full max-w-md">

        @if (state() === 'loading') {
        <div class="text-center py-16">
          <div class="animate-spin rounded-full h-10 w-10 mx-auto" style="border:3px solid var(--surface-card-border);border-top-color:var(--brand-primary);"></div>
          <p class="mt-4 text-sm font-medium" style="color:var(--neutral-500);">Validando encuesta...</p>
        </div>
        }

        @if (state() === 'invalid') {
        <div class="rounded-2xl p-8 text-center" style="background:var(--surface-card);border:1px solid var(--surface-card-border);">
          <div class="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4" style="background:color-mix(in srgb, var(--brand-error) 15%, transparent);">
            <svg class="w-7 h-7" style="color:var(--brand-error);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z"/>
            </svg>
          </div>
          <h2 class="text-lg font-bold mb-2" style="color:var(--neutral-700);">Enlace inválido</h2>
          <p class="text-sm" style="color:var(--neutral-500);">Este enlace de encuesta no es válido o ha expirado.</p>
        </div>
        }

        @if (state() === 'submitted') {
        <div class="rounded-2xl p-8 text-center" style="background:var(--surface-card);border:1px solid var(--surface-card-border);">
          <div class="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4" style="background:color-mix(in srgb, var(--brand-success) 15%, transparent);">
            <svg class="w-7 h-7" style="color:var(--brand-success);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
          </div>
          <h2 class="text-lg font-bold mb-2" style="color:var(--neutral-700);">¡Gracias por tu opinión!</h2>
          <p class="text-sm" style="color:var(--neutral-500);">Tu respuesta nos ayuda a mejorar la calidad de nuestro servicio.</p>
        </div>
        }

        @if (state() === 'ready') {
        <div class="rounded-2xl p-8" style="background:var(--surface-card);border:1px solid var(--surface-card-border);">
          <!-- Header -->
          <div class="text-center mb-8">
            <div class="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4" style="background:color-mix(in srgb, var(--brand-primary) 15%, transparent);">
              <svg class="w-7 h-7" style="color:var(--brand-primary);" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
            </div>
            <h2 class="text-xl font-bold" style="color:var(--neutral-700);">¿Cómo calificas tu experiencia?</h2>
            <p class="mt-2 text-sm" style="color:var(--neutral-500);">Tu opinión es muy importante para nosotros</p>
          </div>

          <!-- Star rating -->
          <div class="flex justify-center gap-2 mb-8">
            @for (star of [1,2,3,4,5]; track star) {
            <button type="button" (click)="selectScore(star)"
                    class="w-12 h-12 rounded-full flex items-center justify-center text-2xl transition-all duration-200 hover:scale-110"
                    [style.background]="selectedScore() >= star ? 'var(--brand-primary)' : 'var(--surface-card-border)'"
                    [style.color]="selectedScore() >= star ? 'var(--neutral-700)' : 'var(--neutral-400)'">
              {{ selectedScore() >= star ? '★' : '☆' }}
            </button>
            }
          </div>

          <!-- Score labels -->
          <div class="flex justify-between text-xs px-2 mb-6" style="color:var(--neutral-500);">
            <span>Muy malo</span>
            <span>Excelente</span>
          </div>

          <!-- Feedback text -->
          <div class="mb-6">
            <label class="block text-sm font-medium mb-2" style="color:var(--neutral-700);">
              Comentario <span style="color:var(--neutral-500);">(opcional)</span>
            </label>
            <textarea [(ngModel)]="feedback" name="feedback" rows="4"
                      class="w-full px-4 py-3 rounded-xl text-sm focus:outline-none resize-none transition-all"
                      style="background:transparent;border:1px solid var(--surface-card-border);color:var(--neutral-700);"
                      placeholder="Cuéntanos más sobre tu experiencia..."></textarea>
          </div>

          <!-- Error -->
          @if (errorMsg()) {
          <div class="mb-4 p-3 rounded-xl text-sm" style="background:color-mix(in srgb, var(--brand-error) 12%, transparent);color:var(--brand-error);border:1px solid color-mix(in srgb, var(--brand-error) 20%, transparent);">
            {{ errorMsg() }}
          </div>
          }

          <!-- Submit -->
          <button (click)="submit()" [disabled]="submitting() || selectedScore() === 0"
                  class="w-full py-3 rounded-xl text-sm font-bold transition-all disabled:opacity-40 hover:opacity-90"
                  style="background:var(--brand-primary);color:var(--neutral-700);">
            {{ submitting() ? 'Enviando...' : 'Enviar calificación' }}
          </button>
        </div>
        }

      </div>
    </div>
  `
})
export class SurveyComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private http = inject(HttpClient);

  state = signal<'loading' | 'ready' | 'submitted' | 'invalid'>('loading');
  selectedScore = signal(0);
  feedback = '';
  submitting = signal(false);
  errorMsg = signal('');
  private token = '';

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      this.token = params['token'] || '';
      if (!this.token) {
        this.state.set('invalid');
        return;
      }
      this.http.post<{valid: boolean}>('/api/v1/surveys/validate-token', { token: this.token })
        .subscribe({
          next: () => this.state.set('ready'),
          error: () => this.state.set('invalid')
        });
    });
  }

  selectScore(score: number): void {
    this.selectedScore.set(score);
    this.errorMsg.set('');
  }

  submit(): void {
    if (this.selectedScore() === 0) {
      this.errorMsg.set('Selecciona una calificación para continuar');
      return;
    }

    this.submitting.set(true);
    this.errorMsg.set('');

    this.http.post('/api/v1/surveys/submit', {
      token: this.token,
      score: this.selectedScore(),
      feedback: this.feedback
    }).subscribe({
      next: () => {
        this.state.set('submitted');
        this.submitting.set(false);
      },
      error: (err) => {
        this.submitting.set(false);
        if (err.status === 422 || err.status === 400) {
          this.errorMsg.set('Ya has respondido esta encuesta anteriormente.');
        } else {
          this.errorMsg.set('Error al enviar la encuesta. Intenta de nuevo.');
        }
      }
    });
  }
}
