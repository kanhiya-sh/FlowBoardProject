import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import { User } from '../../core/models/user.model';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-profile',
  standalone: false,
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss'
})
export class ProfileComponent implements OnInit, OnDestroy {
  user: User | null = null;
  profileForm = this.fb.group({
    fullName: ['', Validators.required],
    username: ['', Validators.required],
    avatarUrl: ['']
  });
  passwordForm = this.fb.group({
    oldPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(6)]]
  });
  private destroy$ = new Subject<void>();

  constructor(private fb: FormBuilder, private auth: AuthService, private toast: ToastService) {}

  ngOnInit(): void {
    this.auth.currentUser$.pipe(takeUntil(this.destroy$)).subscribe(user => {
      this.user = user;
      if (user) {
        this.profileForm.patchValue({
          fullName: user.fullName,
          username: user.username,
          avatarUrl: user.avatarUrl || ''
        });
      }
    });
  }

  saveProfile(): void {
    if (!this.user || this.profileForm.invalid) return;
    const value = this.profileForm.getRawValue();
    this.auth.updateProfile(this.user.userId, {
      fullName: value.fullName || '',
      username: value.username || '',
      avatarUrl: value.avatarUrl || null
    }).subscribe({
      next: () => this.toast.success('Profile updated.'),
      error: () => this.toast.error('Could not update profile.')
    });
  }

  changePassword(): void {
    if (!this.user || this.passwordForm.invalid) return;
    const value = this.passwordForm.getRawValue();
    this.auth.changePassword(this.user.userId, {
      oldPassword: value.oldPassword || '',
      newPassword: value.newPassword || ''
    }).subscribe({
      next: () => { this.passwordForm.reset(); this.toast.success('Password changed.'); },
      error: () => this.toast.error('Could not change password.')
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
