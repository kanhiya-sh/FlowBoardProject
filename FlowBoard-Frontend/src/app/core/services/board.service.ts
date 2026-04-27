import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Board, BoardMember, BoardRole } from '../models/board.model';

@Injectable({ providedIn: 'root' })
export class BoardService {
  private base = environment.apiBase;
  constructor(private http: HttpClient) {}

  createBoard(body: { workspaceId: number; name: string; description?: string; background?: string; visibility: string }): Observable<Board> {
    return this.http.post<Board>(`${this.base}/boards`, body);
  }

  getBoard(boardId: number): Observable<Board> {
    return this.http.get<Board>(`${this.base}/boards/${boardId}`);
  }

  getBoardsByWorkspace(workspaceId: number): Observable<Board[]> {
    return this.http.get<Board[]>(`${this.base}/boards/workspace/${workspaceId}`);
  }

  updateBoard(boardId: number, body: Partial<Board>): Observable<Board> {
    return this.http.put<Board>(`${this.base}/boards/${boardId}`, body);
  }

  closeBoard(boardId: number): Observable<Board> {
    return this.http.put<Board>(`${this.base}/boards/${boardId}/close`, {});
  }

  deleteBoard(boardId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/boards/${boardId}`);
  }

  addMember(boardId: number, body: { userId: number; role: BoardRole }): Observable<BoardMember> {
    return this.http.post<BoardMember>(`${this.base}/boards/${boardId}/members`, body);
  }

  removeMember(boardId: number, userId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/boards/${boardId}/members/${userId}`);
  }

  updateMemberRole(boardId: number, userId: number, role: BoardRole): Observable<BoardMember> {
    return this.http.put<BoardMember>(`${this.base}/boards/${boardId}/members/${userId}/role`, { role });
  }

  getMembers(boardId: number): Observable<BoardMember[]> {
    return this.http.get<BoardMember[]>(`${this.base}/boards/${boardId}/members`);
  }
}
