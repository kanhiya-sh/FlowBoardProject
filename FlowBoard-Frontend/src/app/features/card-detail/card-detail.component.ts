import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, forkJoin, switchMap, takeUntil } from 'rxjs';
import { Attachment } from '../../core/models/attachment.model';
import { BoardMember } from '../../core/models/board.model';
import { Card, CardPriority, CardStatus } from '../../core/models/card.model';
import { Checklist } from '../../core/models/checklist.model';
import { Comment } from '../../core/models/comment.model';
import { Label } from '../../core/models/label.model';
import { TaskList } from '../../core/models/list.model';
import { AttachmentService } from '../../core/services/attachment.service';
import { BoardService } from '../../core/services/board.service';
import { CardService } from '../../core/services/card.service';
import { ChecklistService } from '../../core/services/checklist.service';
import { CommentService } from '../../core/services/comment.service';
import { LabelService } from '../../core/services/label.service';
import { ListService } from '../../core/services/list.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-card-detail',
  standalone: false,
  templateUrl: './card-detail.component.html',
  styleUrl: './card-detail.component.scss'
})
export class CardDetailComponent implements OnInit, OnDestroy {
  card?: Card;
  lists: TaskList[] = [];
  members: BoardMember[] = [];
  labels: Label[] = [];
  cardLabels: Label[] = [];
  checklists: Checklist[] = [];
  attachments: Attachment[] = [];
  comments: Comment[] = [];
  loading = true;
  priorities: CardPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
  statuses: CardStatus[] = ['TO_DO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'];
  form = this.fb.group({
    title: ['', Validators.required],
    description: [''],
    dueDate: [''],
    startDate: [''],
    coverColor: ['#ffffff'],
    assigneeId: [null as number | null]
  });
  commentForm = this.fb.group({ content: ['', Validators.required] });
  checklistForm = this.fb.group({ title: ['', Validators.required] });
  attachmentForm = this.fb.group({
    fileName: ['', Validators.required],
    fileUrl: ['', Validators.required],
    fileType: ['', Validators.required],
    sizeKb: [0, Validators.required]
  });
  private boardId = 0;
  private cardId = 0;
  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private cardsApi: CardService,
    private boardsApi: BoardService,
    private listsApi: ListService,
    private labelsApi: LabelService,
    private checklistApi: ChecklistService,
    private attachmentsApi: AttachmentService,
    private commentsApi: CommentService,
    private toast: ToastService
  ) {}

  ngOnInit(): void {
    this.route.paramMap.pipe(
      switchMap(params => {
        this.boardId = Number(params.get('boardId'));
        this.cardId = Number(params.get('cardId'));
        return forkJoin({
          card: this.cardsApi.getCard(this.cardId),
          lists: this.listsApi.getListsByBoard(this.boardId),
          members: this.boardsApi.getMembers(this.boardId),
          labels: this.labelsApi.getLabelsByBoard(this.boardId),
          cardLabels: this.labelsApi.getLabelsByCard(this.cardId),
          checklists: this.checklistApi.getChecklistsByCard(this.cardId),
          attachments: this.attachmentsApi.getAttachmentsByCard(this.cardId),
          comments: this.commentsApi.getCommentsByCard(this.cardId)
        });
      }),
      takeUntil(this.destroy$)
    ).subscribe({
      next: data => {
        this.card = data.card;
        this.lists = data.lists;
        this.members = data.members;
        this.labels = data.labels;
        this.cardLabels = data.cardLabels;
        this.checklists = data.checklists;
        this.attachments = data.attachments;
        this.comments = [...data.comments].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        this.form.patchValue({
          title: data.card.title,
          description: data.card.description || '',
          dueDate: this.dateValue(data.card.dueDate),
          startDate: this.dateValue(data.card.startDate),
          coverColor: data.card.coverColor || '#ffffff',
          assigneeId: data.card.assigneeId || null
        });
        this.loading = false;
      },
      error: () => { this.toast.error('Could not load card.'); this.loading = false; }
    });
  }

  saveDetails(): void {
    if (!this.card || this.form.invalid) return;
    const value = this.form.getRawValue();
    this.cardsApi.updateCard(this.card.cardId, {
      title: value.title || '',
      description: value.description || '',
      dueDate: value.dueDate || null,
      startDate: value.startDate || null,
      coverColor: value.coverColor || '#ffffff'
    }).subscribe(card => { this.card = card; this.toast.success('Card updated.'); });
  }

  setPriority(priority: CardPriority): void {
    if (!this.card) return;
    this.cardsApi.updatePriority(this.card.cardId, priority).subscribe(card => this.card = card);
  }

  setStatus(status: CardStatus): void {
    if (!this.card) return;
    this.cardsApi.updateStatus(this.card.cardId, status).subscribe(card => this.card = card);
  }

  assign(): void {
    if (!this.card) return;
    this.cardsApi.assignCard(this.card.cardId, this.form.controls.assigneeId.value).subscribe(card => this.card = card);
  }

  toggleLabel(label: Label): void {
    if (!this.card) return;
    const attached = this.hasLabel(label);
    const request = attached
      ? this.labelsApi.removeLabelFromCard(label.labelId, this.card.cardId)
      : this.labelsApi.addLabelToCard(label.labelId, this.card.cardId);
    request.subscribe(() => {
      this.cardLabels = attached ? this.cardLabels.filter(item => item.labelId !== label.labelId) : [...this.cardLabels, label];
    });
  }

  addChecklist(): void {
    if (!this.card || this.checklistForm.invalid) return;
    this.checklistApi.createChecklist({ cardId: this.card.cardId, title: this.checklistForm.controls.title.value || '' }).subscribe(item => {
      this.checklists = [...this.checklists, { ...item, items: item.items || [] }];
      this.checklistForm.reset();
    });
  }

  addItemToChecklist(checklist: Checklist): void {
    const text = (checklist._newItem || '').trim();
    if (!text) return;
    this.checklistApi.addItem({ checklistId: checklist.checklistId, text }).subscribe(item => {
      checklist.items = [...(checklist.items || []), item];
      checklist._newItem = '';
    });
  }

  toggleItem(itemId: number, checklist: Checklist): void {
    this.checklistApi.toggleItem(itemId).subscribe(item => {
      checklist.items = checklist.items.map(current => current.itemId === item.itemId ? item : current);
    });
  }

  deleteChecklist(checklist: Checklist): void {
    this.checklistApi.deleteChecklist(checklist.checklistId).subscribe(() => {
      this.checklists = this.checklists.filter(item => item.checklistId !== checklist.checklistId);
    });
  }

  addAttachment(): void {
    if (!this.card || this.attachmentForm.invalid) return;
    const value = this.attachmentForm.getRawValue();
    this.attachmentsApi.addAttachment({
      cardId: this.card.cardId,
      fileName: value.fileName || '',
      fileUrl: value.fileUrl || '',
      fileType: value.fileType || '',
      sizeKb: Number(value.sizeKb)
    }).subscribe(item => {
      this.attachments = [...this.attachments, item];
      this.attachmentForm.reset({ sizeKb: 0 });
    });
  }

  deleteAttachment(id: number): void {
    this.attachmentsApi.deleteAttachment(id).subscribe(() => this.attachments = this.attachments.filter(item => item.attachmentId !== id));
  }

  addComment(): void {
    if (!this.card || this.commentForm.invalid) return;
    this.commentsApi.createComment({ cardId: this.card.cardId, content: this.commentForm.controls.content.value || '' }).subscribe(comment => {
      this.comments = [comment, ...this.comments];
      this.commentForm.reset();
    });
  }

  reply(comment: Comment, content: string): void {
    if (!this.card || !content.trim()) return;
    this.commentsApi.createComment({ cardId: this.card.cardId, content, parentCommentId: comment.commentId }).subscribe(reply => {
      comment.replies = [...(comment.replies || []), reply];
      comment.replying = false;
    });
  }

  updateComment(comment: Comment, content: string): void {
    this.commentsApi.updateComment(comment.commentId, content).subscribe(updated => {
      comment.content = updated.content;
      comment.editing = false;
    });
  }

  deleteComment(comment: Comment): void {
    this.commentsApi.deleteComment(comment.commentId).subscribe(() => this.comments = this.comments.filter(item => item.commentId !== comment.commentId));
  }

  archive(): void {
    if (!this.card) return;
    this.cardsApi.archiveCard(this.card.cardId).subscribe(card => this.card = card);
  }

  remove(): void {
    if (!this.card || !confirm('Delete this card?')) return;
    this.cardsApi.deleteCard(this.card.cardId).subscribe(() => this.close());
  }

  close(): void {
    this.router.navigate(['/board', this.boardId]);
  }

  hasLabel(label: Label): boolean {
    return this.cardLabels.some(item => item.labelId === label.labelId);
  }

  progress(checklist: Checklist): number {
    const total = checklist.items?.length || 0;
    if (!total) return 0;
    return Math.round((checklist.items.filter(item => item.isCompleted).length / total) * 100);
  }

  private dateValue(value?: string | null): string {
    return value ? value.slice(0, 10) : '';
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
