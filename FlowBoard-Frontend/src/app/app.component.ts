import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { AuthService } from './core/services/auth.service';
import { ToastMessage, ToastService } from './core/services/toast.service';
import { User } from './core/models/user.model';

@Component({
  selector: 'app-root',
  standalone: false,
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  currentUser$: Observable<User | null> = this.auth.currentUser$;
  toasts$: Observable<ToastMessage[]> = this.toast.messages$;

  constructor(public router: Router, private auth: AuthService, public toast: ToastService) {}

  isAuthPage(): boolean {
    return this.router.url.startsWith('/login') || this.router.url.startsWith('/register');
  }
}
