import {Injectable, inject} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {Observable} from 'rxjs';
import {environment} from '../../../environments/environment';
import {UserResource} from './user-resource';
import {AuthResponse} from './auth-response';
import {SignInRequest} from './sign-in.request';
import {SignUpRequest} from './sign-up.request';

/**
 * HTTP client for the Identity and Access Management endpoints of the backend.
 */
@Injectable({
    providedIn: 'root'
})
export class AuthApi {
    private readonly http = inject(HttpClient);
    private readonly usersUrl =
        `${environment.AgriDronProviderApiBaseUrl}${environment.AgriDronProviderUsersEndpointPath}`;
    private readonly signInUrl =
        `${environment.AgriDronProviderApiBaseUrl}${environment.AgriDronProviderSignInEndpointPath}`;

    /**
     * Authenticates a user with username and password.
     * @param request - The credentials of the user.
     * @returns Stream with the authenticated user and its JWT token.
     */
    signIn(request: SignInRequest): Observable<AuthResponse> {
        return this.http.post<AuthResponse>(this.signInUrl, request);
    }

    /**
     * Registers a new user with its roles.
     * @param request - The user data to register.
     * @returns Stream with the created user, without the password.
     */
    signUp(request: SignUpRequest): Observable<UserResource> {
        return this.http.post<UserResource>(this.usersUrl, request);
    }

    /**
     * Retrieves a registered user by its identifier.
     * Requires a valid bearer token.
     * @param userId - The identifier of the user.
     * @returns Stream with the user data.
     */
    getUserById(userId: number): Observable<UserResource> {
        return this.http.get<UserResource>(`${this.usersUrl}/${userId}`);
    }
}
