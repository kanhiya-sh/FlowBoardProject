import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Comment } from '../models/comment.model';

@Injectable({ providedIn: 'root' })
export class CommentService {
  private base = environment.apiBase;
  constructor(private http: HttpClient) {}

  createComment(body: { cardId: number; content: string; parentCommentId?: number | null }): Observable<Comment> {
    return this.http.post<Comment>(`${this.base}/comments`, body);
  }

  getCommentsByCard(cardId: number): Observable<Comment[]> {
    return this.http.get<Comment[]>(`${this.base}/comments/card/${cardId}`);
  }

  getReplies(commentId: number): Observable<Comment[]> {
    return this.http.get<Comment[]>(`${this.base}/comments/${commentId}/replies`);
  }

  updateComment(commentId: number, content: string): Observable<Comment> {
    return this.http.put<Comment>(`${this.base}/comments/${commentId}`, { content });
  }

  deleteComment(commentId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/comments/${commentId}`);
  }
}
