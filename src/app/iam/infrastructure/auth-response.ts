/**
 * Response returned by POST /api/v1/authentication/sign-in.
 * It carries the authenticated user identity and the JWT bearer token.
 */
export interface AuthResponse {
    id: number;
    username: string;
    roles: string[];
    token: string;
}
