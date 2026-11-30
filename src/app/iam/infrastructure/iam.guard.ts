import {CanActivateFn, Router} from '@angular/router';
import {IamStore} from '../application/iam.store';
import {inject} from '@angular/core';

/**
 * Blocks protected routes when no authenticated IAM session exists.
 * Without a session, the user is redirected to the sign-in page.
 */
export const iamGuard: CanActivateFn = () => {
  const store = inject(IamStore);
  const router = inject(Router);

  if (store.isSignedIn()) {
    return true;
  }

  return router.createUrlTree(['/auth/sign-in']);
};

/**
 * Blocks the sign-in and sign-up pages when an authenticated IAM session already exists.
 * An authenticated user is redirected to the home page.
 */
export const guestGuard: CanActivateFn = () => {
  const store = inject(IamStore);
  const router = inject(Router);

  if (store.isSignedIn()) {
    return router.createUrlTree(['/home']);
  }

  return true;
};
