import {UserRole} from './user-role.enum';

/**
 * Captures the data required to register a new IAM account.
 */
export class SignUpCommand {
  #username: string;
  #email: string;
  #password: string;
  #role: UserRole;

  /**
   * Creates a new command instance.
   * @param props - Account values for sign-up.
   */
  constructor(props: { username: string; email: string; password: string; role: UserRole }) {
    this.#username = props.username;
    this.#email = props.email;
    this.#password = props.password;
    this.#role = props.role;
  }

  /**
   * Gets the username for sign-up.
   * @returns The username.
   */
  get username(): string {
    return this.#username;
  }

  /**
   * Sets the username for sign-up.
   * @param value The username.
   */
  set username(value: string) {
    this.#username = value;
  }

  /**
   * Gets the email for sign-up.
   * @returns The email.
   */
  get email(): string {
    return this.#email;
  }

  /**
   * Sets the email for sign-up.
   * @param value The email.
   */
  set email(value: string) {
    this.#email = value;
  }

  /**
   * Gets the password for sign-up.
   * @returns The password.
   */
  get password(): string {
    return this.#password;
  }

  /**
   * Sets the password for sign-up.
   * @param value The password.
   */
  set password(value: string) {
    this.#password = value;
  }

  /**
   * Gets the role for sign-up.
   * @returns The role.
   */
  get role(): UserRole {
    return this.#role;
  }

  /**
   * Sets the role for sign-up.
   * @param value The role.
   */
  set role(value: UserRole) {
    this.#role = value;
  }
}
