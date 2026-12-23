import type { User } from '@modules/iam/domain/entities/user.entity.js';
import type {
  ListUsersFilter,
  ListUsersResult,
  UsersRepository,
} from '@modules/iam/domain/repositories/users.repository.js';
import type { UniqueEntityID } from '@shared/kernel/unique-entity-id.js';

export class InMemoryUsersRepository implements UsersRepository {
  readonly items: User[] = [];

  async findById(id: UniqueEntityID): Promise<User | null> {
    return this.items.find((user) => user.id.equals(id)) ?? null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const normalize = email.trim().toLowerCase();
    return this.items.find((user) => user.email.toString() === normalize) ?? null;
  }

  async countActiveAdmins(): Promise<number> {
    return this.items.filter((user) => user.isAdmin() && user.isActive).length;
  }

  async list(filter: ListUsersFilter): Promise<ListUsersResult> {
    const search = filter.search?.trim().toLowerCase();

    const filtered = this.items.filter((user) => {
      if (filter.role !== undefined && user.role !== filter.role) {
        return false;
      }

      if (filter.isActive !== undefined && user.isActive !== filter.isActive) {
        return false;
      }

      if (
        search &&
        !user.displayName.toLowerCase().includes(search) &&
        !user.email.value.includes(search)
      ) {
        return false;
      }

      return true;
    });

    const start = (filter.page - 1) * filter.pageSize;

    return {
      items: filtered.slice(start, start + filter.pageSize),
      totalItems: filtered.length,
    };
  }

  async create(user: User): Promise<void> {
    this.items.push(user);
  }

  async save(user: User): Promise<void> {
    const index = this.items.findIndex((item) => item.id.equals(user.id));
    if (index >= 0) {
      this.items[index] = user;
    }
  }
}
