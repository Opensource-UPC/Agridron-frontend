import {SignInResource, SignInResponse} from './sign-in-response';
import {SignInCommand} from '../domain/model/sign-in.command';
import {SignInRequest} from './sign-in.request';
import {UserRole} from '../domain/model/user-role.enum';

/**
 * Prefix the backend adds to every role name (ROLE_FARMER, ROLE_OPERATOR).
 */
const BACKEND_ROLE_PREFIX = 'ROLE_';

/**
 * Maps IAM sign-in commands and endpoint payloads.
 */
export class SignInAssembler {
  /**
   * Converts the endpoint response into an application-level resource.
   * @param response - Raw response returned by the sign-in endpoint.
   * @returns Mapped sign-in resource.
   */
  toResourceFromResponse(response: SignInResponse): SignInResource {
    return {
      id: response.id,
      username: response.username,
      role: this.toRoleFromBackendRoles(response.roles),
      token: response.token
    } as SignInResource;
  }

  /**
   * Converts a sign-in command into the request payload expected by the API.
   * @param command - Domain command with credentials.
   * @returns Mapped request payload.
   */
  toRequestFromCommand(command: SignInCommand): SignInRequest {
    return {
      username: command.username,
      password: command.password
    } as SignInRequest;
  }

  /**
   * Converts the backend role names into the domain role.
   * AgriDron users have a single role, so the first known role is used.
   * @param roles - Role names returned by the backend, for example ['ROLE_FARMER'].
   * @returns The domain role, or FARMER when no known role is present.
   */
  private toRoleFromBackendRoles(roles: string[]): UserRole {
    if (!roles) {
      return UserRole.FARMER;
    }

    for (const backendRole of roles) {
      const roleName = backendRole.replace(BACKEND_ROLE_PREFIX, '');

      if (roleName === UserRole.FARMER) {
        return UserRole.FARMER;
      }
      if (roleName === UserRole.OPERATOR) {
        return UserRole.OPERATOR;
      }
    }

    return UserRole.FARMER;
  }
}
