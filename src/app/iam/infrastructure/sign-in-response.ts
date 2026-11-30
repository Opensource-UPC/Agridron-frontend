import {BaseResource, BaseResponse} from '../../shared/infrastructure/base-response';
import {UserRole} from '../domain/model/user-role.enum';

/**
 * Resource returned by the sign-in endpoint, ready for the application layer.
 */
export interface SignInResource extends BaseResource {
  id: number;
  username: string;
  role: UserRole;
  token: string;
}

/**
 * Response shape returned by the sign-in endpoint.
 * Roles use the backend names, for example ROLE_FARMER or ROLE_OPERATOR.
 */
export interface SignInResponse extends BaseResponse {
  id: number;
  username: string;
  roles: string[];
  token: string;
}
