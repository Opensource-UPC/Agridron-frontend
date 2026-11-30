/**
 * Resource payload sent to the sign-up endpoint.
 */
export interface SignUpRequest {
  /** Username for the new account. */
  username: string;
  /** Email for the new account. */
  email: string;
  /** Raw password for the new account. */
  password: string;
  /** Backend role names for the new account, for example ROLE_FARMER. */
  roles: string[];
}
