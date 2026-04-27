import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, Subject } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Workspace, WorkspaceMember, WorkspaceRole, WorkspaceVisibility } from '../models/workspace.model';

@Injectable({ providedIn: 'root' })
export class WorkspaceService {
  private base = environment.apiBase;
  private refreshSubject = new Subject<void>();
  refresh$ = this.refreshSubject.asObservable();
  constructor(private http: HttpClient) {}

  triggerRefresh(): void { this.refreshSubject.next(); }

  createWorkspace(body: { name: string; description?: string; visibility: WorkspaceVisibility }): Observable<Workspace> {
    return this.http.post<Workspace>(`${this.base}/workspaces`, body);
  }

  getMyWorkspaces(): Observable<Workspace[]> {
    return this.http.get<Workspace[]>(`${this.base}/workspaces/my`);
  }

  getWorkspace(id: number): Observable<Workspace> {
    return this.http.get<Workspace>(`${this.base}/workspaces/${id}`);
  }

  updateWorkspace(id: number, body: Partial<Workspace>): Observable<Workspace> {
    return this.http.put<Workspace>(`${this.base}/workspaces/${id}`, body);
  }

  deleteWorkspace(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/workspaces/${id}`);
  }

  addMember(id: number, body: { userId: number; role: WorkspaceRole }): Observable<WorkspaceMember> {
    return this.http.post<WorkspaceMember>(`${this.base}/workspaces/${id}/members`, body);
  }

  removeMember(id: number, userId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/workspaces/${id}/members/${userId}`);
  }

  updateMemberRole(id: number, userId: number, role: WorkspaceRole): Observable<WorkspaceMember> {
    return this.http.put<WorkspaceMember>(`${this.base}/workspaces/${id}/members/${userId}/role`, { role });
  }

  getMembers(id: number): Observable<WorkspaceMember[]> {
    return this.http.get<WorkspaceMember[]>(`${this.base}/workspaces/${id}/members`);
  }
}
