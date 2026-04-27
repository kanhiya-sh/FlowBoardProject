import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, forkJoin, switchMap, takeUntil } from 'rxjs';
import { Board } from '../../core/models/board.model';
import { Workspace, WorkspaceMember } from '../../core/models/workspace.model';
import { User } from '../../core/models/user.model';
import { AuthService } from '../../core/services/auth.service';
import { BoardService } from '../../core/services/board.service';
import { ToastService } from '../../core/services/toast.service';
import { WorkspaceService } from '../../core/services/workspace.service';

@Component({
  selector: 'app-workspace',
  standalone: false,
  templateUrl: './workspace.component.html',
  styleUrl: './workspace.component.scss'
})
export class WorkspaceComponent implements OnInit, OnDestroy {
  workspace?: Workspace;
  boards: Board[] = [];
  members: WorkspaceMember[] = [];
  users: User[] = [];
  loading = true;
  boardModal = false;
  inviteModal = false;
  boardForm = this.fb.group({
    name: ['', Validators.required],
    description: [''],
    background: ['#0052cc'],
    visibility: ['PRIVATE', Validators.required]
  });
  inviteForm = this.fb.group({
    query: [''],
    userId: [0, Validators.required],
    role: ['MEMBER', Validators.required]
  });
  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private workspacesApi: WorkspaceService,
    private boardsApi: BoardService,
    private auth: AuthService,
    private toast: ToastService
  ) {}

  ngOnInit(): void {
    this.route.paramMap.pipe(
      switchMap(params => {
        const id = Number(params.get('id'));
        this.loading = true;
        return forkJoin({
          workspace: this.workspacesApi.getWorkspace(id),
          boards: this.boardsApi.getBoardsByWorkspace(id),
          members: this.workspacesApi.getMembers(id)
        });
      }),
      takeUntil(this.destroy$)
    ).subscribe({
      next: data => { this.workspace = data.workspace; this.boards = data.boards; this.members = data.members; this.loading = false; },
      error: () => { this.toast.error('Could not load workspace.'); this.loading = false; }
    });
  }

  searchUsers(): void {
    const query = this.inviteForm.controls.query.value || '';
    if (query.trim().length < 2) return;
    this.auth.searchUsers(query.trim()).subscribe(users => (this.users = users));
  }

  createBoard(): void {
    if (!this.workspace || this.boardForm.invalid) return;
    const value = this.boardForm.getRawValue();
    this.boardsApi.createBoard({
      workspaceId: this.workspace.workspaceId,
      name: value.name || '',
      description: value.description || '',
      background: value.background || '#0052cc',
      visibility: value.visibility || 'PRIVATE'
    }).subscribe({
      next: board => { this.boards = [board, ...this.boards]; this.boardModal = false; this.toast.success('Board created.'); },
      error: () => this.toast.error('Could not create board.')
    });
  }

  invite(): void {
    if (!this.workspace || this.inviteForm.invalid) return;
    const value = this.inviteForm.getRawValue();
    this.workspacesApi.addMember(this.workspace.workspaceId, { userId: Number(value.userId), role: value.role as 'ADMIN' | 'MEMBER' }).subscribe({
      next: member => { this.members = [...this.members, member]; this.inviteModal = false; this.toast.success('Member invited.'); },
      error: () => this.toast.error('Could not invite member.')
    });
  }

  deleteWorkspace(): void {
    if (!this.workspace || !confirm('Delete this workspace?')) return;
    this.workspacesApi.deleteWorkspace(this.workspace.workspaceId).subscribe(() => this.router.navigate(['/dashboard']));
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
