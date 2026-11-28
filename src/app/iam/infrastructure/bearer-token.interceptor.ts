import {inject} from '@angular/core';
import {HttpErrorResponse, HttpEvent, HttpHandlerFn, HttpRequest} from '@angular/common/http';
import {Observable, catchError, throwError} from 'rxjs';
import {environment} from '../../../environments/environment';
import {AuthenticationService} from '../application/authentication.service';

/**
 * Adds the JWT bearer token to every request sent to the real backend.
 * When the backend answers 401 (missing, invalid or expired token), the session is closed
 * and the user is sent back to the sign-in page.
 *
 * It must run after the hybrid interceptor, because it needs the final backend URL.
 */
export function bearerTokenInterceptor(
    request: HttpRequest<unknown>,
    next: HttpHandlerFn
): Observable<HttpEvent<unknown>> {
    const isBackendRequest = request.url.startsWith(environment.realBackendApiUrl);
    if (!isBackendRequest) {
        return next(request);
    }

    const authenticationService = inject(AuthenticationService);
    const token = authenticationService.token();
    const isSignInRequest = request.url.endsWith(environment.AgriDronProviderSignInEndpointPath);

    let authorizedRequest = request;
    if (token && !isSignInRequest) {
        authorizedRequest = request.clone({
            setHeaders: {Authorization: `Bearer ${token}`}
        });
    }

    return next(authorizedRequest).pipe(
        catchError((error: HttpErrorResponse) => {
            if (error.status === 401 && !isSignInRequest) {
                authenticationService.signOut();
            }
            return throwError(() => error);
        })
    );
}
