import { Injectable } from '@angular/core';
import { AuthUser } from './auth.types';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly storageKey = 'approval_system_auth_user';

  setSessionFromLoginResponse(response: unknown): AuthUser | null {
    const payload = this.extractUserPayload(response);
    if (!payload) {
      return null;
    }

    const roleId = Number(payload['role_id'] ?? payload['roleId'] ?? 0);
    if (!payload['id'] || !payload['name'] || !roleId) {
      return null;
    }

    const user: AuthUser = {
      id: Number(payload['id']),
      name: String(payload['name']),
      email: payload['email'] ? String(payload['email']) : undefined,
      employee_code: payload['employee_code'] ? String(payload['employee_code']) : undefined,
      role_id: roleId,
      role_name: this.resolveRoleName(undefined, roleId),
      department: payload['department'] ? String(payload['department']) : null
    };

    this.writeStorage(user);
    return user;
  }

  getCurrentUser(): AuthUser | null {
    const raw = this.readStorage();
    if (!raw) {
      return null;
    }

    try {
      const parsed = JSON.parse(raw) as AuthUser;
      if (!parsed?.role_id) {
        return parsed;
      }

      return {
        ...parsed,
        role_name: this.resolveRoleName(undefined, parsed.role_id)
      };
    } catch {
      return null;
    }
  }

  isLoggedIn(): boolean {
    return !!this.getCurrentUser();
  }

  logout(): void {
    this.removeStorage();
  }

  getHeaderDisplayName(user: AuthUser): string {
    if (this.shouldShowDepartment(user) && user.department) {
      return `${user.name} - ${user.department}`;
    }

    return user.name;
  }

  private shouldShowDepartment(user: AuthUser): boolean {
    return user.role_name === 'MANAGER' || user.role_name === 'USER' || user.role_id === 3 || user.role_id === 4;
  }

  private resolveRoleName(roleName: unknown, roleId: number): string {
    if (typeof roleName === 'string' && roleName.trim()) {
      return roleName.trim().toUpperCase();
    }

    switch (roleId) {
      case 1:
        return 'ADMIN';
      case 2:
        return 'LEADERSHIP';
      case 3:
        return 'MANAGER';
      case 4:
        return 'USER';
      default:
        return 'UNKNOWN';
    }
  }

  private extractUserPayload(response: unknown): Record<string, unknown> | null {
    if (!response || typeof response !== 'object') {
      return null;
    }

    const candidate = response as Record<string, unknown>;
    if (candidate['user'] && typeof candidate['user'] === 'object') {
      return candidate['user'] as Record<string, unknown>;
    }

    if (candidate['data'] && typeof candidate['data'] === 'object') {
      return candidate['data'] as Record<string, unknown>;
    }

    return candidate;
  }

  private readStorage(): string | null {
    try {
      return globalThis.sessionStorage?.getItem(this.storageKey) ?? null;
    } catch {
      return null;
    }
  }

  private writeStorage(user: AuthUser): void {
    try {
      globalThis.sessionStorage?.setItem(this.storageKey, JSON.stringify(user));
      // Clear legacy local storage session so stale users do not leak across tabs.
      globalThis.localStorage?.removeItem(this.storageKey);
    } catch {
      // Ignore storage errors.
    }
  }

  private removeStorage(): void {
    try {
      globalThis.sessionStorage?.removeItem(this.storageKey);
      globalThis.localStorage?.removeItem(this.storageKey);
    } catch {
      // Ignore storage errors.
    }
  }
}
