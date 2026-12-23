import type { SortOrder, UserRole } from '@futatlas/libs/contracts';
import type { User } from '../entities/user.entity.js';
import type { UniqueEntityID } from '@shared/kernel/unique-entity-id.js';

export const USERS_REPOSITORY = Symbol('USERS_REPOSITORY');

export interface ListUsersFilter {
  readonly page: number;
  readonly pageSize: number;
  readonly search?: string;
  readonly role?: UserRole;
  readonly isActive?: boolean;
  readonly sortBy?: string;
  readonly sortOrder?: SortOrder;
}

export interface ListUsersResult {
  readonly items: readonly User[];
  readonly totalItems: number;
}

export interface UsersRepository {
  findById(id: UniqueEntityID): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  countActiveAdmins(): Promise<number>;
  list(filter: ListUsersFilter): Promise<ListUsersResult>;
  create(user: User): Promise<void>;
  save(user: User): Promise<void>;
}
