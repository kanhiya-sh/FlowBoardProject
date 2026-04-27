import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subject, takeUntil } from 'rxjs';
import { Workspace } from '../../../core/models/workspace.model';
import { WorkspaceService } from '../../../core/services/workspace.service';

@Component({
  selector: 'app-sidebar',
  standalone: false,
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss'
})
export class SidebarComponent implements OnInit, OnDestroy {
  workspaces: Workspace[] = [];
  collapsed = false;
  private destroy$ = new Subject<void>();

  constructor(private workspaceService: WorkspaceService) {}

  ngOnInit(): void {
    this.load();
    this.workspaceService.refresh$.pipe(takeUntil(this.destroy$)).subscribe(() => this.load());
  }

  private load(): void {
    this.workspaceService.getMyWorkspaces().pipe(takeUntil(this.destroy$)).subscribe({
      next: items => (this.workspaces = items),
      error: () => (this.workspaces = [])
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
