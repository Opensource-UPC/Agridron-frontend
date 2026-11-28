/**
 * Request body sent to POST /api/v1/users to register a new user.
 * Roles use the backend names, for example ROLE_FARMER or ROLE_OPERATOR.
 */
export interface SignUpRequest {
    username: string;
    email: string;
    password: string;
    roles: string[];
}
