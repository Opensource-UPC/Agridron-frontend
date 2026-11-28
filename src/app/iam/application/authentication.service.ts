import {Injectable, inject, signal, computed} from '@angular/core';
import {HttpErrorResponse} from '@angular/common/http';
import {Router} from '@angular/router';
import {User} from '../domain/model/user.entity';
import {UserRole} from '../domain/model/user-role.enum';
import {SignInCommand} from '../domain/model/sign-in.command';
import {SignUpCommand} from '../domain/model/sign-up.command';
import {AuthApi} from '../infrastructure/auth-api';
import {AuthAssembler} from '../infrastructure/auth-assembler';

/**
 * Shape persisted in localStorage to survive page reloads.
 * The password is never stored.
 */
interface StoredUser {
    id: number | null;
    username: string;
    email: string;
    role: UserRole;
}

/**
 * Restores the current user from localStorage, ignoring malformed entries.
 * @returns The stored user or null when there is no valid session.
 */
function readStoredUser(): User | null {
    const raw = localStorage.getItem('user');
    if (!raw) return null;

    try {
        const stored = JSON.parse(raw) as StoredUser;
        if (!stored.username) return null;
        return new User(stored.id, stored.username, stored.email, '', stored.role);
    } catch {
        localStorage.removeItem('user');
        return null;
    }
}

@Injectable({
    providedIn: 'root'
})
export class AuthenticationService {
    private readonly authApi = inject(AuthApi);
    private readonly router = inject(Router);

    // Private reactive signals
    #currentUser = signal<User | null>(readStoredUser());
    #token = signal<string | null>(localStorage.getItem('token'));
    #loading = signal<boolean>(false);
    #error = signal<string | null>(null);

    // Readonly public signals
    readonly currentUser = this.#currentUser.asReadonly();
    readonly token = this.#token.asReadonly();
    readonly isAuthenticated = computed(() => this.#token() !== null);
    readonly currentRole = computed(() => this.#currentUser()?.role ?? null);
    readonly loading = this.#loading.asReadonly();
    readonly error = this.#error.asReadonly();

    /**
     * Persists the active session so it survives a page reload.
     * @param user - The authenticated user.
     * @param token - The session token.
     */
    private storeSession(user: User, token: string): void {
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify({
            id: user.id,
            username: user.username,
            email: user.email,
            role: user.role
        } satisfies StoredUser));
        this.#token.set(token);
        this.#currentUser.set(user);
    }

    /**
     * Removes the persisted session.
     */
    private clearSession(): void {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        this.#token.set(null);
        this.#currentUser.set(null);
    }

    /**
     * Handles signing in a user.
     * Stores the JWT token returned by the backend and then loads the full profile.
     */
    signIn(command: SignInCommand): void {
        this.#loading.set(true);
        this.#error.set(null);

        const request = AuthAssembler.toSignInRequestFromCommand(command);

        this.authApi.signIn(request).subscribe({
            next: (response) => {
                const user = AuthAssembler.toEntityFromAuthResponse(response);
                this.storeSession(user, response.token);
                this.loadProfile(response.id, response.token);
                this.#loading.set(false);
                this.router.navigate(['/home']);
            },
            error: () => {
                this.#error.set('iam.signIn.invalidCredentials');
                this.#loading.set(false);
            }
        });
    }

    /**
     * Handles signing up a user.
     * The backend does not return a token on sign-up, so the new user signs in right after.
     */
    signUp(command: SignUpCommand): void {
        this.#loading.set(true);
        this.#error.set(null);

        const request = AuthAssembler.toSignUpRequestFromCommand(command);

        this.authApi.signUp(request).subscribe({
            next: () => {
                const signInCommand = new SignInCommand(command.username, command.password);
                this.signIn(signInCommand);
            },
            error: (error: HttpErrorResponse) => {
                this.#error.set(this.toSignUpErrorKey(error));
                this.#loading.set(false);
            }
        });
    }

    /**
     * Loads the complete user data (including the email) after signing in.
     * @param userId - The identifier of the authenticated user.
     * @param token - The token of the current session.
     */
    private loadProfile(userId: number, token: string): void {
        this.authApi.getUserById(userId).subscribe({
            next: (resource) => {
                const user = AuthAssembler.toEntityFromResource(resource);
                this.storeSession(user, token);
            },
            error: (error) => {
                console.error('The user profile could not be loaded', error);
            }
        });
    }

    /**
     * Translates a failed sign-up into a translation key for the view.
     * @param error - The HTTP error returned by the backend.
     * @returns The translation key of the message to show.
     */
    private toSignUpErrorKey(error: HttpErrorResponse): string {
        if (error.status === 409) {
            return 'iam.signUp.accountExists';
        }
        return 'iam.signUp.signUpError';
    }

    /**
     * Clears session and logs out user.
     */
    signOut(): void {
        this.clearSession();
        this.router.navigate(['/auth/sign-in']);
    }

    /**
     * Validates if user has the required role.
     */
    hasAccess(user: User | null, requiredRole: UserRole): boolean {
        if (!user) return false;
        return user.hasRole(requiredRole);
    }
}