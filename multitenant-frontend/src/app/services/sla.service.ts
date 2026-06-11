import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

export interface SlaPolicy {
  id: number | null;
  tenantId: string;
  priority: string;
  responseTimeMinutes: number;
  resolutionTimeMinutes: number;
}

export interface WorkingHours {
  dayOfWeek: string;
  start: string;
  end: string;
}

export interface Holiday {
  date: string;
  description: string;
  country?: string;
}

export interface BusinessCalendar {
  tenantId: string;
  workingDays: string[];
  hours: WorkingHours[];
  holidays: Holiday[];
}

@Injectable({ providedIn: 'root' })
export class SlaService {
  private readonly apiUrl = '/api/v1/sla';
  private readonly policiesSignal = signal<SlaPolicy[]>([]);
  private readonly calendarSignal = signal<BusinessCalendar | null>(null);
  private readonly defaultsSignal = signal<SlaPolicy[]>([]);

  readonly policies = this.policiesSignal.asReadonly();
  readonly calendar = this.calendarSignal.asReadonly();
  readonly defaults = this.defaultsSignal.asReadonly();

  constructor(private http: HttpClient) {}

  fetchPolicies(): Observable<SlaPolicy[]> {
    return this.http.get<SlaPolicy[]>(this.apiUrl + '/policies').pipe(
      tap(p => this.policiesSignal.set(p))
    );
  }

  savePolicy(policy: SlaPolicy): Observable<SlaPolicy> {
    return this.http.post<SlaPolicy>(this.apiUrl + '/policies', policy).pipe(
      tap(saved => {
        this.policiesSignal.update(list => {
          const idx = list.findIndex(p => p.priority === saved.priority);
          if (idx >= 0) {
            list[idx] = saved;
            return [...list];
          }
          return [...list, saved];
        });
      })
    );
  }

  fetchCalendar(): Observable<BusinessCalendar> {
    return this.http.get<BusinessCalendar>(this.apiUrl + '/calendar').pipe(
      tap(c => this.calendarSignal.set(c))
    );
  }

  saveCalendar(calendar: BusinessCalendar): Observable<BusinessCalendar> {
    return this.http.post<BusinessCalendar>(this.apiUrl + '/calendar', calendar).pipe(
      tap(saved => this.calendarSignal.set(saved))
    );
  }

  fetchDefaults(): Observable<SlaPolicy[]> {
    return this.http.get<SlaPolicy[]>('/api/v1/admin/sla-defaults').pipe(
      tap(d => this.defaultsSignal.set(d))
    );
  }

  saveDefault(policy: SlaPolicy): Observable<SlaPolicy> {
    return this.http.post<SlaPolicy>('/api/v1/admin/sla-defaults', policy).pipe(
      tap(saved => {
        this.defaultsSignal.update(list => {
          const idx = list.findIndex(p => p.priority === saved.priority);
          if (idx >= 0) {
            list[idx] = saved;
            return [...list];
          }
          return [...list, saved];
        });
      })
    );
  }
}
