import type { OAuthProvider } from '@futatlas/libs/contracts';
import { Entity, type UniqueEntityID } from '@shared/kernel/index.js';

export interface UserIdentityProps {
  userId: UniqueEntityID;
  provider: OAuthProvider;
  providerAccountId: string;
}

export class UserIdentity extends Entity<UserIdentityProps> {
  private constructor(props: UserIdentityProps, id?: UniqueEntityID) {
    super(props, id);
  }

  get userId(): UniqueEntityID {
    return this.props.userId;
  }

  get provider(): OAuthProvider {
    return this.props.provider;
  }

  get providerAccountId(): string {
    return this.props.providerAccountId;
  }

  static create(props: UserIdentityProps, id?: UniqueEntityID): UserIdentity {
    return new UserIdentity(props, id);
  }

  static reconstitute(props: UserIdentityProps, id: UniqueEntityID): UserIdentity {
    return new UserIdentity(props, id);
  }
}
