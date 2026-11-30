import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { TranslatePipe } from '@ngx-translate/core';
import { IamStore } from '../../../application/iam.store';

@Component({
  selector: 'app-user-profile',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    TranslatePipe
  ],
  templateUrl: './user-profile.html',
  styleUrl: './user-profile.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UserProfile {
  private readonly router = inject(Router);
  readonly store = inject(IamStore);

  readonly user = this.store.currentUser;
  readonly role = this.store.currentRole;
  readonly isAuthenticated = this.store.isSignedIn;

  /** First letter of the username, shown in the avatar. */
  readonly initial = computed(() => this.user()?.username?.charAt(0).toUpperCase() ?? '');

  onSignOut(): void {
    this.store.signOut(this.router);
  }
}
