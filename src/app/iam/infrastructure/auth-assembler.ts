import {User} from '../domain/model/user.entity';
import {UserRole} from '../domain/model/user-role.enum';
import {SignInCommand} from '../domain/model/sign-in.command';
import {SignUpCommand} from '../domain/model/sign-up.command';
import {AuthResponse} from './auth-response';
import {UserResource} from './user-resource';
import {SignInRequest} from './sign-in.request';
import {SignUpRequest} from './sign-up.request';

/**
 * Prefix the backend adds to every role name (ROLE_FARMER, ROLE_OPERATOR).
 */
const BACKEND_ROLE_PREFIX = 'ROLE_';

/**
 * Assembler to translate between IAM API resources and domain entities/commands.
 */
export class AuthAssembler {

    /**
     * Builds the domain user from the sign-in response.
     * The sign-in response does not include the email, so it starts empty.
     * @param response - The authenticated user returned by the backend.
     * @returns The authenticated user entity.
     */
    static toEntityFromAuthResponse(response: AuthResponse): User {
        const role = AuthAssembler.toRoleFromBackendRoles(response.roles);
        return new User(response.id, response.username, '', '', role);
    }

    /**
     * Builds the domain user from a user resource.
     * @param resource - The user returned by the backend.
     * @returns The user entity with its email and role.
     */
    static toEntityFromResource(resource: UserResource): User {
        const role = AuthAssembler.toRoleFromBackendRoles(resource.roles);
        return new User(resource.id, resource.username, resource.email, '', role);
    }

    static toSignInRequestFromCommand(command: SignInCommand): SignInRequest {
        return {
            username: command.username,
            password: command.password
        };
    }

    static toSignUpRequestFromCommand(command: SignUpCommand): SignUpRequest {
        return {
            username: command.username,
            email: command.email,
            password: command.password,
            roles: [BACKEND_ROLE_PREFIX + command.role]
        };
    }

    /**
     * Converts the backend role names into the domain role.
     * AgriDron users have a single role, so the first known role is used.
     * @param roles - Role names returned by the backend, for example ['ROLE_FARMER'].
     * @returns The domain role, or FARMER when no known role is present.
     */
    private static toRoleFromBackendRoles(roles: string[]): UserRole {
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
