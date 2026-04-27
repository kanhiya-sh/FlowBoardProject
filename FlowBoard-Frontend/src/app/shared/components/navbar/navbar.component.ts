import { Component, ElementRef, HostListener, OnDestroy, OnInit } from '@angular/core';
import { FormControl } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged, interval, of, startWith, switchMap, takeUntil } from 'rxjs';
import { User } from '../../../core/models/user.model';
import { Notification } from '../../../core/models/notification.model';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-navbar',
  standalone: false,
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss'
})
export class NavbarComponent implements OnInit, OnDestroy {
  search = new FormControl('', { nonNullable: true });
  currentUser: User | null = null;
  results: User[] = [];
  notifications: Notification[] = [];
  unreadCount = 0;
  showNotifications = false;
  showUserMenu = false;
  private destroy$ = new Subject<void>();

  constructor(
    private auth: AuthService,
    private notificationsApi: NotificationService,
    private router: Router,
    private elementRef: ElementRef
  ) {}

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.showNotifications = false;
      this.showUserMenu = false;
      this.results = [];
    }
  }

  ngOnInit(): void {
    this.auth.currentUser$.pipe(takeUntil(this.destroy$)).subscribe(user => (this.currentUser = user));

    this.search.valueChanges.pipe(
      debounceTime(250),
      distinctUntilChanged(),
      switchMap(query => query.trim().length > 1 ? this.auth.searchUsers(query.trim()) : of([])),
      takeUntil(this.destroy$)
    ).subscribe(users => (this.results = users));

    interval(30000).pipe(
      startWith(0),
      switchMap(() => this.notificationsApi.getUnreadCount()),
      takeUntil(this.destroy$)
    ).subscribe({ next: count => (this.unreadCount = count), error: () => (this.unreadCount = 0) });
  }

  openNotifications(): void {
    this.showNotifications = !this.showNotifications;
    this.showUserMenu = false;
    if (this.showNotifications) this.loadNotifications();
  }

  toggleUserMenu(): void {
    this.showUserMenu = !this.showUserMenu;
    this.showNotifications = false;
  }

  loadNotifications(): void {
    this.notificationsApi.getNotifications().pipe(takeUntil(this.destroy$)).subscribe(items => {
      this.notifications = [...items].sort((a, b) => Number(a.isRead) - Number(b.isRead));
    });
  }

  markRead(item: Notification): void {
    this.notificationsApi.markRead(item.notificationId).subscribe(() => {
      item.isRead = true;
      this.unreadCount = Math.max(0, this.unreadCount - 1);
    });
  }

  markAllRead(): void {
    this.notificationsApi.markAllRead().subscribe(() => {
      this.notifications = this.notifications.map(item => ({ ...item, isRead: true }));
      this.unreadCount = 0;
    });
  }

  goProfile(): void {
    this.showUserMenu = false;
    this.router.navigate(['/profile']);
  }

  logout(): void {
    this.auth.logout();
  }

  getNotificationIcon(type: string): string {
    switch (type) {
      case 'ASSIGNMENT': return '👤';
      case 'MENTION': return '@';
      case 'DUE_DATE': return '📅';
      case 'COMMENT': return '💬';
      case 'MOVE': return '↔';
      case 'ATTACHMENT': return '📎';
      default: return '🔔';
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
