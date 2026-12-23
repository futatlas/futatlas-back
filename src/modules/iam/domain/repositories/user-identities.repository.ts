import type { OAuthProvider } from '@futatlas/libs/contracts';
import type { UserIdentity } from '../entities/user-identity.entity.js';
import type { UniqueEntityID } from '@shared/kernel/index.js';

export const USER_IDENTITIES_REPOSITORY = Symbol('USER_IDENTITIES_REPOSITORY');

export interface UserIdentitiesRepository {
  findByProviderAccount(
    provider: OAuthProvider,
    providerAccountId: string,
  ): Promise<UserIdentity | null>;
  findByUserId(userId: UniqueEntityID): Promise<readonly UserIdentity[]>;
  create(identity: UserIdentity): Promise<void>;
}
