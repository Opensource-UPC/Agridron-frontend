import {computed, inject, Injectable, signal} from '@angular/core';
import {Router} from '@angular/router';
import {User} from '../domain/model/user.entity';
import {UserRole} from '../domain/model/user-role.enum';
import {SignInCommand} from '../domain/model/sign-in.command';
import {SignUpCommand} from '../domain/model/sign-up.command';
import {IamApi} from '../infrastructure/iam-api';

/**
 * Holds IAM application state and orchestrates authentication flows.
 *
 * The session (token, username, user ID, role and email) is kept in localStorage,
 * so it is restored when the page is reloaded.
 */
@Injectable({providedIn: 'root'})
export class IamStore {
  private readonly iamApi = inject(IamApi);
  private readonly isSignedInSignal = signal<boolean>(false);
  private readonly currentUsernameSignal = signal<string | null>(null);
  private readonly currentUserIdSignal = signal<number | null>(null);
  private readonly currentRoleSignal = signal<UserRole | null>(null);
  private readonly currentEmailSignal = signal<string | null>(null);
  private readonly loadingSignal = signal<boolean>(false);
  private readonly errorSignal = signal<string | null>(null);

  /**
   * Readonly signal indicating if the user is signed in.
   */
  readonly isSignedIn = this.isSignedInSignal.asReadonly();

  /**
   * Readonly signal for the current username.
   */
  readonly currentUsername = this.currentUsernameSignal.asReadonly();

  /**
   * Readonly signal for the current user ID.
   */
  readonly currentUserId = this.currentUserIdSignal.asReadonly();

  /**
   * Readonly signal for the current user role.
   */
  readonly currentRole = this.currentRoleSignal.asReadonly();

  /**
   * Readonly signal for the current user email.
   */
  readonly currentEmail = this.currentEmailSignal.asReadonly();

  /**
   * Readonly signal indicating if a sign-in or sign-up request is in progress.
   */
  readonly loading = this.loadingSignal.asReadonly();

  /**
   * Readonly signal with the translation key of the last authentication error.
   */
  readonly error = this.errorSignal.asReadonly();

  /**
   * Computed signal for the current authentication token.
   */
  readonly currentToken = computed(() => {
    if (this.isSignedIn()) {
      return localStorage.getItem('token');
    }
    return null;
  });

  /**
   * Computed signal for the current user entity, or null when there is no session.
   */
  readonly currentUser = computed(() => {
    const id = this.currentUserId();
    const username = this.currentUsername();
    const role = this.currentRole();

    if (!this.isSignedIn() || id === null || username === null || role === null) {
      return null;
    }

    return new User({
      id: id,
      username: username,
      email: this.currentEmail() ?? '',
      role: role
    });
  });

  /**
   * Creates an instance of IamStore and restores the session saved in localStorage.
   */
  constructor() {
    const token = localStorage.getItem('token');
    const username = localStorage.getItem('username');
    const userId = localStorage.getItem('userId');
    const role = localStorage.getItem('role');

    if (token && username && userId && role) {
      this.isSignedInSignal.set(true);
      this.currentUsernameSignal.set(username);
      this.currentUserIdSignal.set(Number(userId));
      this.currentRoleSignal.set(role as UserRole);
      this.currentEmailSignal.set(localStorage.getItem('email'));
    } else {
      this.isSignedInSignal.set(false);
      this.currentUsernameSignal.set(null);
      this.currentUserIdSignal.set(null);
      this.currentRoleSignal.set(null);
      this.currentEmailSignal.set(null);
    }
  }

  /**
   * Executes sign-in and updates authentication state.
   * @param signInCommand - Credentials command.
   * @param router - Router used for post-auth navigation.
   */
  signIn(signInCommand: SignInCommand, router: Router) {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    this.iamApi.signIn(signInCommand).subscribe({
      next: (signInResource) => {
        localStorage.setItem('token', signInResource.token);
        localStorage.setItem('username', signInResource.username);
        localStorage.setItem('userId', String(signInResource.id));
        localStorage.setItem('role', signInResource.role);

        this.isSignedInSignal.set(true);
        this.currentUsernameSignal.set(signInResource.username);
        this.currentUserIdSignal.set(signInResource.id);
        this.currentRoleSignal.set(signInResource.role);
        this.loadingSignal.set(false);

        this.loadCurrentUserEmail(signInResource.id);
        router.navigate(['/home']).then();
      },
      error: (err) => {
        console.error('Sign-in failed:', err);
        this.clearSession();
        this.errorSignal.set('iam.signIn.invalidCredentials');
        this.loadingSignal.set(false);
        router.navigate(['/auth/sign-in']).then();
      }
    });
  }

  /**
   * Executes sign-up and routes to the sign-in flow on success.
   * @param signUpCommand - Registration command.
   * @param router - Router used for post-sign-up navigation.
   */
  signUp(signUpCommand: SignUpCommand, router: Router) {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    this.iamApi.signUp(signUpCommand).subscribe({
      next: (signUpResource) => {
        console.log('Sign-up successful:', signUpResource);
        this.loadingSignal.set(false);
        router.navigate(['/auth/sign-in']).then();
      },
      error: (err: Error) => {
        console.error('Sign-up failed:', err);
        this.clearSession();

        if (err.message.endsWith('409')) {
          this.errorSignal.set('iam.signUp.accountExists');
        } else {
          this.errorSignal.set('iam.signUp.signUpError');
        }

        this.loadingSignal.set(false);
        router.navigate(['/auth/sign-up']).then();
      }
    });
  }

  /**
   * Clears local authentication state and redirects to sign-in.
   * @param router - Router used for sign-out navigation.
   */
  signOut(router: Router) {
    this.clearSession();
    router.navigate(['/auth/sign-in']).then();
  }

  /**
   * Loads the email of the signed-in user, which the sign-in response does not include.
   * @param userId - The identifier of the signed-in user.
   */
  private loadCurrentUserEmail(userId: number) {
    this.iamApi.getUserById(userId).subscribe({
      next: (userResource) => {
        localStorage.setItem('email', userResource.email);
        this.currentEmailSignal.set(userResource.email);
      },
      error: (err) => {
        console.error('The user email could not be loaded:', err);
      }
    });
  }

  /**
   * Removes the saved session from localStorage and resets the authentication state.
   */
  private clearSession() {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    localStorage.removeItem('userId');
    localStorage.removeItem('role');
    localStorage.removeItem('email');

    this.isSignedInSignal.set(false);
    this.currentUsernameSignal.set(null);
    this.currentUserIdSignal.set(null);
    this.currentRoleSignal.set(null);
    this.currentEmailSignal.set(null);
  }
}
