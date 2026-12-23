import { Entity, UniqueEntityID } from '@shared/kernel/index.js';

export interface RefreshTokenProps {
  userId: UniqueEntityID;
  familyId: UniqueEntityID;
  tokenHash: string;
  replacedByTokenId: UniqueEntityID | null;
  userAgent: string | null;
  ipAddress: string | null;
  expiresAt: Date;
  revokedAt: Date | null;
}

export interface CreateRefreshTokenInput {
  readonly userId: UniqueEntityID;
  readonly familyId?: UniqueEntityID;
  readonly tokenHash: string;
  readonly expiresAt: Date;
  readonly userAgent?: string | null;
  readonly ipAddress?: string | null;
}

export class RefreshToken extends Entity<RefreshTokenProps> {
  private constructor(props: RefreshTokenProps, id?: UniqueEntityID) {
    super(props, id);
  }

  get userId(): UniqueEntityID {
    return this.props.userId;
  }

  get familyId(): UniqueEntityID {
    return this.props.familyId;
  }

  get tokenHash(): string {
    return this.props.tokenHash;
  }

  get replacedByTokenId(): UniqueEntityID | null {
    return this.props.replacedByTokenId;
  }

  get userAgent(): string | null {
    return this.props.userAgent;
  }

  get ipAddress(): string | null {
    return this.props.ipAddress;
  }

  get expiresAt(): Date {
    return this.props.expiresAt;
  }

  get revokedAt(): Date | null {
    return this.props.revokedAt;
  }

  isExpired(now = new Date()): boolean {
    return this.props.expiresAt.getTime() <= now.getTime();
  }

  isRevoked(): boolean {
    return this.props.revokedAt !== null;
  }

  isReplaced(): boolean {
    return this.props.replacedByTokenId !== null;
  }

  isActive(now = new Date()): boolean {
    return !this.isRevoked() && !this.isExpired(now);
  }

  revoke(now = new Date()): void {
    if (this.props.revokedAt === null) {
      this.props.revokedAt = now;
    }
  }

  markReplacedBy(nextTokenId: UniqueEntityID, now = new Date()): void {
    this.props.replacedByTokenId = nextTokenId;
    this.props.revokedAt = now;
  }

  static create(input: CreateRefreshTokenInput, id?: UniqueEntityID): RefreshToken {
    return new RefreshToken(
      {
        userId: input.userId,
        familyId: input.familyId ?? new UniqueEntityID(),
        tokenHash: input.tokenHash,
        replacedByTokenId: null,
        userAgent: input.userAgent ?? null,
        ipAddress: input.ipAddress ?? null,
        expiresAt: input.expiresAt,
        revokedAt: null,
      },
      id,
    );
  }

  static reconstitute(props: RefreshTokenProps, id: UniqueEntityID): RefreshToken {
    return new RefreshToken(props, id);
  }
}
