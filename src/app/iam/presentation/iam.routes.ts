import { Routes } from '@angular/router';
import { authenticationGuard, guestGuard } from '../application/authentication.guard';

export const iamRoutes: Routes = [
    {
        path: '',
        redirectTo: 'sign-in',
        pathMatch: 'full'
    },
    {
        path: 'sign-in',
        canActivate: [guestGuard],
        loadComponent: () =>
            import('./components/sign-in/sign-in').then(m => m.SignIn)
    },
    {
        path: 'sign-up',
        canActivate: [guestGuard],
        loadComponent: () =>
            import('./components/sign-up/sign-up').then(m => m.SignUp)
    },
    {
        path: 'profile',
        canActivate: [authenticationGuard],
        loadComponent: () =>
            import('./components/user-profile/user-profile').then(m => m.UserProfile)
    }
];