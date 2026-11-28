/**
 * Resource representation of a user returned by the IAM backend.
 * The password is never part of the response.
 */
export interface UserResource {
    id: number;
    username: string;
    email: string;
    roles: string[];
}
