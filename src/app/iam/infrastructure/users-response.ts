import {BaseResource, BaseResponse} from '../../shared/infrastructure/base-response';

/**
 * Resource describing a user returned by IAM endpoints.
 */
export interface UserResource extends BaseResource {
  id: number;
  username: string;
  email: string;
}

/**
 * Response shape returned by the user query endpoint.
 * Roles use the backend names, for example ROLE_FARMER or ROLE_OPERATOR.
 */
export interface UserResponse extends BaseResponse, UserResource {
  roles: string[];
}
