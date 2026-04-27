import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import { Workspace } from '../../core/models/workspace.model';
import { WorkspaceService } from '../../core/services/workspace.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-dashboard',
  standalone: false,
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit, OnDestroy {
  workspaces: Workspace[] = [];
  loading = true;
  modalOpen = false;
  form = this.fb.group({
    name: ['', Validators.required],
    description: [''],
    visibility: ['PRIVATE', Validators.required]
  });
  private destroy$ = new Subject<void>();

  constructor(private fb: FormBuilder, private workspacesApi: WorkspaceService, private toast: ToastService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.workspacesApi.getMyWorkspaces().pipe(takeUntil(this.destroy$)).subscribe({
      next: items => { this.workspaces = items; this.loading = false; },
      error: () => { this.toast.error('Could not load workspaces.'); this.loading = false; }
    });
  }

  create(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    this.workspacesApi.createWorkspace({
      name: value.name || '',
      description: value.description || '',
      visibility: value.visibility as 'PUBLIC' | 'PRIVATE'
    }).subscribe({
      next: workspace => {
        this.workspaces = [workspace, ...this.workspaces];
        this.modalOpen = false;
        this.form.reset({ visibility: 'PRIVATE' });
        this.toast.success('Workspace created.');
        this.workspacesApi.triggerRefresh();
      },
      error: () => this.toast.error('Could not create workspace.')
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
