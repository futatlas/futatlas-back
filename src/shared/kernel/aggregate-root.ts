import { Entity } from './entity.js';
import type { UniqueEntityID } from './unique-entity-id.js';

export interface DomainEvent {
  readonly occurredAt: Date;
  getAggregateId(): UniqueEntityID;
}

export abstract class AggregateRoot<Props> extends Entity<Props> {
  private _domainEvents: DomainEvent[] = [];

  get domainEvents(): readonly DomainEvent[] {
    return this._domainEvents;
  }

  protected addDomainEvent(event: DomainEvent): void {
    this._domainEvents.push(event);
  }

  clearEvents(): void {
    this._domainEvents = [];
  }
}
