import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { TaskList } from '../models/list.model';

@Injectable({ providedIn: 'root' })
export class ListService {
  private base = environment.apiBase;
  constructor(private http: HttpClient) {}

  createList(body: { boardId: number; name: string; color?: string }): Observable<TaskList> {
    return this.http.post<TaskList>(`${this.base}/lists`, body);
  }

  getListsByBoard(boardId: number): Observable<TaskList[]> {
    return this.http.get<TaskList[]>(`${this.base}/lists/board/${boardId}`);
  }

  getList(listId: number): Observable<TaskList> {
    return this.http.get<TaskList>(`${this.base}/lists/${listId}`);
  }

  updateList(listId: number, body: { name?: string; color?: string }): Observable<TaskList> {
    return this.http.put<TaskList>(`${this.base}/lists/${listId}`, body);
  }

  deleteList(listId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/lists/${listId}`);
  }

  reorderLists(boardId: number, listIds: number[]): Observable<void> {
    return this.http.put<void>(`${this.base}/lists/board/${boardId}/reorder`, { listIds });
  }

  archiveList(listId: number): Observable<TaskList> {
    return this.http.post<TaskList>(`${this.base}/lists/${listId}/archive`, {});
  }

  unarchiveList(listId: number): Observable<TaskList> {
    return this.http.post<TaskList>(`${this.base}/lists/${listId}/unarchive`, {});
  }

  getArchivedLists(boardId: number): Observable<TaskList[]> {
    return this.http.get<TaskList[]>(`${this.base}/lists/board/${boardId}/archived`);
  }
}
