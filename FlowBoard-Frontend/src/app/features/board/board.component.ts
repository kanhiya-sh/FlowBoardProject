import { CdkDragDrop, moveItemInArray, transferArrayItem } from '@angular/cdk/drag-drop';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, forkJoin, of, switchMap, takeUntil } from 'rxjs';
import { Board } from '../../core/models/board.model';
import { Card } from '../../core/models/card.model';
import { TaskList } from '../../core/models/list.model';
import { BoardService } from '../../core/services/board.service';
import { CardService } from '../../core/services/card.service';
import { ListService } from '../../core/services/list.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-board',
  standalone: false,
  templateUrl: './board.component.html',
  styleUrl: './board.component.scss'
})
export class BoardComponent implements OnInit, OnDestroy {
  board?: Board;
  lists: TaskList[] = [];
  loading = true;
  addListOpen = false;
  activeCardId?: number;
  listForm = this.fb.group({ name: ['', Validators.required], color: ['#0052cc'] });
  cardForms = new Map<number, ReturnType<FormBuilder['group']>>();
  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private boardsApi: BoardService,
    private listsApi: ListService,
    private cardsApi: CardService,
    private toast: ToastService
  ) {}

  ngOnInit(): void {
    this.route.paramMap.pipe(
      switchMap(params => {
        const boardId = Number(params.get('id'));
        this.loading = true;
        return forkJoin({
          board: this.boardsApi.getBoard(boardId),
          lists: this.listsApi.getListsByBoard(boardId)
        });
      }),
      switchMap(data => {
        this.board = data.board;
        if (!data.lists.length) return of([]);
        return forkJoin(data.lists.map(list => this.cardsApi.getCardsByList(list.listId).pipe(
          switchMap(cards => of({ ...list, cards }))
        )));
      }),
      takeUntil(this.destroy$)
    ).subscribe({
      next: lists => {
        this.lists = lists;
        this.lists.forEach(list => this.ensureCardForm(list.listId));
        this.loading = false;
      },
      error: () => { this.toast.error('Could not load board.'); this.loading = false; }
    });
  }

  getDropListIds(): string[] {
    return this.lists.map(list => 'list-' + list.listId);
  }

  ensureCardForm(listId: number): ReturnType<FormBuilder['group']> {
    if (!this.cardForms.has(listId)) {
      this.cardForms.set(listId, this.fb.group({ title: ['', Validators.required] }));
    }
    return this.cardForms.get(listId)!;
  }

  createList(): void {
    if (!this.board || this.listForm.invalid) return;
    const value = this.listForm.getRawValue();
    this.listsApi.createList({ boardId: this.board.boardId, name: value.name || '', color: value.color || '#0052cc' }).subscribe({
      next: list => {
        this.lists = [...this.lists, { ...list, cards: [] }];
        this.ensureCardForm(list.listId);
        this.listForm.reset({ color: '#0052cc' });
        this.addListOpen = false;
      },
      error: () => this.toast.error('Could not add list.')
    });
  }

  createCard(list: TaskList): void {
    const form = this.ensureCardForm(list.listId);
    if (form.invalid) return;
    const title = String(form.get('title')?.value || '');
    this.cardsApi.createCard({ listId: list.listId, title, priority: 'MEDIUM' }).subscribe({
      next: card => { list.cards = [...(list.cards || []), card]; form.reset(); },
      error: () => this.toast.error('Could not add card.')
    });
  }

  saveListName(list: TaskList, name: string): void {
    const trimmed = name.trim();
    list.editing = false;
    if (!trimmed || trimmed === list.name) return;
    const previous = list.name;
    list.name = trimmed;
    this.listsApi.updateList(list.listId, { name: trimmed, color: list.color }).subscribe({
      error: () => { list.name = previous; this.toast.error('Could not rename list.'); }
    });
  }

  archiveList(list: TaskList): void {
    this.listsApi.archiveList(list.listId).subscribe({
      next: () => this.lists = this.lists.filter(item => item.listId !== list.listId),
      error: () => this.toast.error('Could not archive list.')
    });
  }

  deleteList(list: TaskList): void {
    if (!confirm('Delete this list?')) return;
    this.listsApi.deleteList(list.listId).subscribe(() => this.lists = this.lists.filter(item => item.listId !== list.listId));
  }

  onListDrop(event: CdkDragDrop<TaskList[]>): void {
    const previous = [...this.lists];
    moveItemInArray(this.lists, event.previousIndex, event.currentIndex);
    if (!this.board) return;
    this.listsApi.reorderLists(this.board.boardId, this.lists.map(list => list.listId)).subscribe({
      error: () => { this.lists = previous; this.toast.error('List order reverted.'); }
    });
  }

  onCardDrop(event: CdkDragDrop<Card[]>, targetList: TaskList): void {
    const snapshots = this.lists.map(list => ({ list, cards: [...(list.cards || [])] }));
    if (event.previousContainer === event.container) {
      moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
      this.cardsApi.reorderCards(targetList.listId, event.container.data.map(c => c.cardId)).subscribe({
        error: () => this.revertCards(snapshots)
      });
    } else {
      transferArrayItem(event.previousContainer.data, event.container.data, event.previousIndex, event.currentIndex);
      const movedCard = event.container.data[event.currentIndex];
      movedCard.listId = targetList.listId;
      this.cardsApi.moveCard(movedCard.cardId, { targetListId: targetList.listId, targetPosition: event.currentIndex }).subscribe({
        error: () => this.revertCards(snapshots)
      });
    }
  }

  openCard(card: Card): void {
    if (!this.board) return;
    this.activeCardId = card.cardId;
    this.router.navigate(['/board', this.board.boardId, 'card', card.cardId]);
  }

  isOverdue(card: Card): boolean {
    return !!card.dueDate && new Date(card.dueDate).getTime() < Date.now() && card.status !== 'DONE';
  }

  private revertCards(snapshots: { list: TaskList; cards: Card[] }[]): void {
    snapshots.forEach(snapshot => snapshot.list.cards = snapshot.cards);
    this.toast.error('Card move reverted.');
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
