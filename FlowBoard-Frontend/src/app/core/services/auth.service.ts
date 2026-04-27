import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthResponse, User } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private base = environment.apiBase;
  private currentUserSubject = new BehaviorSubject<User | null>(this.getStoredUser());
  currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient, private router: Router) {}

  register(body: { fullName: string; email: string; username: string; password: string }): Observable<User> {
    return this.http.post<User>(`${this.base}/auth/register`, body);
  }

  login(body: { email: string; password: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.base}/auth/login`, body).pipe(tap(res => this.setSession(res)));
  }

  updateProfile(userId: number, body: { fullName: string; username: string; avatarUrl?: string | null }): Observable<User> {
    return this.http.put<User>(`${this.base}/auth/profile/${userId}`, body).pipe(tap(user => this.updateStoredUser(user)));
  }

  changePassword(userId: number, body: { oldPassword: string; newPassword: string }): Observable<void> {
    return this.http.put<void>(`${this.base}/auth/password/${userId}`, body);
  }

  searchUsers(query: string): Observable<User[]> {
    return this.http.get<User[]>(`${this.base}/auth/search`, { params: new HttpParams().set('q', query) });
  }

  deactivate(userId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/auth/deactivate/${userId}`);
  }

  logout(): void {
    localStorage.removeItem('flowboard_token');
    localStorage.removeItem('flowboard_user');
    this.currentUserSubject.next(null);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return localStorage.getItem('flowboard_token');
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  private setSession(res: AuthResponse): void {
    const user: User = {
      userId: res.userId,
      fullName: res.fullName,
      email: res.email,
      username: res.username,
      role: res.role,
      avatarUrl: res.avatarUrl,
      isActive: res.isActive
    };
    localStorage.setItem('flowboard_token', res.token);
    localStorage.setItem('flowboard_user', JSON.stringify(user));
    this.currentUserSubject.next(user);
  }

  private updateStoredUser(user: User): void {
    localStorage.setItem('flowboard_user', JSON.stringify(user));
    this.currentUserSubject.next(user);
  }

  private getStoredUser(): User | null {
    const raw = localStorage.getItem('flowboard_user');
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      localStorage.removeItem('flowboard_user');
      return null;
    }
  }
}
