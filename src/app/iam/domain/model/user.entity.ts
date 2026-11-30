import {BaseEntity} from '../../../shared/domain/model/base-entity';
import {UserRole} from './user-role.enum';

/**
 * Represents an authenticated account in the IAM domain model.
 */
export class User implements BaseEntity {
  #id: number;
  #username: string;
  #email: string;
  #role: UserRole;

  /**
   * Creates a new user entity.
   * @param props - Initialization values.
   */
  constructor(props: { id: number; username: string; email: string; role: UserRole }) {
    this.#id = props.id;
    this.#username = props.username;
    this.#email = props.email;
    this.#role = props.role;
  }

  /**
   * Gets the ID of the user.
   * @returns The ID.
   */
  get id(): number {
    return this.#id;
  }

  /**
   * Sets the ID of the user.
   * @param value The new ID.
   */
  set id(value: number) {
    this.#id = value;
  }

  /**
   * Gets the username of the user.
   * @returns The username.
   */
  get username(): string {
    return this.#username;
  }

  /**
   * Sets the username of the user.
   * @param value The new username.
   */
  set username(value: string) {
    this.#username = value;
  }

  /**
   * Gets the email of the user.
   * @returns The email.
   */
  get email(): string {
    return this.#email;
  }

  /**
   * Sets the email of the user.
   * @param value The new email.
   */
  set email(value: string) {
    this.#email = value;
  }

  /**
   * Gets the role of the user.
   * @returns The role.
   */
  get role(): UserRole {
    return this.#role;
  }

  /**
   * Sets the role of the user.
   * @param value The new role.
   */
  set role(value: UserRole) {
    this.#role = value;
  }
}
