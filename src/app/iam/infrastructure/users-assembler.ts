import {UserResource, UserResponse} from './users-response';

/**
 * Maps IAM user query payloads.
 */
export class UsersAssembler {
  /**
   * Converts the endpoint response into an application-level resource.
   * @param response - Raw response returned by the user query endpoint.
   * @returns Mapped user resource.
   */
  toResourceFromResponse(response: UserResponse): UserResource {
    return {
      id: response.id,
      username: response.username,
      email: response.email
    } as UserResource;
  }
}
