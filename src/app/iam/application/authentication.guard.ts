import {inject} from '@angular/core';
import {Router, UrlTree} from '@angular/router';
import {AuthenticationService} from './authentication.service';

/**
 * Allows the navigation only when there is an active session.
 * Without a session, the user is redirected to the sign-in page.
 */
export function authenticationGuard(): boolean | UrlTree {
    const authenticationService = inject(AuthenticationService);
    const router = inject(Router);

    if (authenticationService.isAuthenticated()) {
        return true;
    }
    return router.createUrlTree(['/auth/sign-in']);
}

/**
 * Allows the navigation to the sign-in and sign-up pages only when there is no active session.
 * An authenticated user is redirected to the home page.
 */
export function guestGuard(): boolean | UrlTree {
    const authenticationService = inject(AuthenticationService);
    const router = inject(Router);

    if (authenticationService.isAuthenticated()) {
        return router.createUrlTree(['/home']);
    }
    return true;
}
