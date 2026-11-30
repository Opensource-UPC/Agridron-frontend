import {environment} from '../../../environments/environment';
import {ErrorHandlingEnabledBaseType} from '../../shared/infrastructure/error-handling-enabled-base-type';
import {HttpClient} from '@angular/common/http';
import {catchError, map, Observable} from 'rxjs';
import {UsersAssembler} from './users-assembler';
import {UserResource, UserResponse} from './users-response';

const usersApiEndpointUrl =
  `${environment.AgriDronProviderApiBaseUrl}${environment.AgriDronProviderUsersEndpointPath}`;

/**
 * Encapsulates IAM user query HTTP operations.
 */
export class UsersApiEndpoint extends ErrorHandlingEnabledBaseType {
  /**
   * Creates an instance of UsersApiEndpoint.
   * @param http The HttpClient for making HTTP requests.
   * @param assembler The assembler for converting responses into resources.
   */
  constructor(private http: HttpClient, private assembler: UsersAssembler) {
    super();
  }

  /**
   * Retrieves a registered user by its identifier.
   * Requires a valid bearer token, added by the IAM interceptor.
   * @param userId - The identifier of the user.
   * @returns Stream with the user resource.
   */
  getById(userId: number): Observable<UserResource> {
    return this.http.get<UserResponse>(`${usersApiEndpointUrl}/${userId}`)
      .pipe(
        map(response => this.assembler.toResourceFromResponse(response)),
        catchError(this.handleError('Failed to get user'))
      );
  }
}
