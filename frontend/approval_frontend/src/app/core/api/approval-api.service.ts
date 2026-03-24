import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface LoginPayload {
  username: string;
  password: string;
}

export interface CreateUserPayload {
  name: string;
  email: string;
  password: string;
  role_id: number;
  department: string;
}

export interface ReviewRequestPayload {
  user_id: number;
  request_id: number;
  approved: 0 | 1;
  manager_comment?: string;
}

export interface CreateRequestPayload {
  user_id: number;
  title: string;
  description: string;
  request_type: 'LEAVE' | 'EXPENSE' | 'GENERAL';
  leave_from?: string | null;
  leave_to?: string | null;
}

@Injectable({ providedIn: 'root' })
export class ApprovalApiService {
  private readonly baseUrl = 'http://localhost:3000';

  constructor(private readonly http: HttpClient) {}

  login(payload: LoginPayload): Observable<Record<string, unknown>> {
    return this.http.post<Record<string, unknown>>(`${this.baseUrl}/users/login`, payload);
  }

  getUsers(): Observable<unknown> {
    return this.http.get<unknown>(`${this.baseUrl}/users`);
  }

  createUser(payload: CreateUserPayload): Observable<{ message?: string }> {
    return this.http.post<{ message?: string }>(`${this.baseUrl}/users/create`, payload);
  }

  getTeamRequests(userId: number, higherHierarchy: boolean): Observable<unknown> {
    return this.http.get<unknown>(`${this.baseUrl}/requests/team-requests/${userId}`, {
      params: {
        higherHierarchy: String(higherHierarchy)
      }
    });
  }

  reviewRequest(payload: ReviewRequestPayload): Observable<{ message?: string }> {
    return this.http.post<{ message?: string }>(`${this.baseUrl}/requests/review-request`, payload);
  }

  getMyRequests(userId: number): Observable<unknown> {
    return this.http.get<unknown>(`${this.baseUrl}/requests/my-requests/${userId}`);
  }

  createRequest(payload: CreateRequestPayload): Observable<{ message?: string }> {
    return this.http.post<{ message?: string }>(`${this.baseUrl}/requests/create`, payload);
  }
}
