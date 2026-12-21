import { describe, expect, it } from 'vitest';
import { AggregateRoot, type DomainEvent } from '@shared/kernel/aggregate-root.js';
import { Entity } from '@shared/kernel/entity.js';
import { UniqueEntityID } from '@shared/kernel/unique-entity-id.js';
import { ValueObject } from '@shared/kernel/value-object.js';

interface DummyProps {
  name: string;
}

class DummyEntity extends Entity<DummyProps> {
  get name(): string {
    return this.props.name;
  }

  static create(props: DummyProps, id?: UniqueEntityID): DummyEntity {
    return new DummyEntity(props, id);
  }
}

class DummyCreatedEvent implements DomainEvent {
  readonly occurredAt = new Date();

  constructor(private readonly aggregateId: UniqueEntityID) {}

  getAggregateId(): UniqueEntityID {
    return this.aggregateId;
  }
}

class DummyAggregate extends AggregateRoot<DummyProps> {
  static create(props: DummyProps, id?: UniqueEntityID): DummyAggregate {
    const aggregate = new DummyAggregate(props, id);
    aggregate.addDomainEvent(new DummyCreatedEvent(aggregate.id));
    return aggregate;
  }
}

interface ColorProps {
  hex: string;
  rgb: number[];
}

class ColorValueObject extends ValueObject<ColorProps> {
  static create(props: ColorProps): ColorValueObject {
    return new ColorValueObject(props);
  }
}

describe('DDD Primitives', () => {
  describe('UniqueEntityID', () => {
    it('generates a valid UUID v4 when no value is provided', () => {
      const id = new UniqueEntityID();

      expect(id.toString()).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      );
    });

    it('compares equality by underlying string value', () => {
      const idA = new UniqueEntityID('11111111-1111-4111-8111-111111111111');
      const idB = new UniqueEntityID('11111111-1111-4111-8111-111111111111');
      const idC = new UniqueEntityID('22222222-2222-4222-8222-222222222222');

      expect(idA.equals(idB)).toBe(true);
      expect(idA.equals(idC)).toBe(false);
      expect(idA.equals(undefined)).toBe(false);
    });
  });

  describe('Entity', () => {
    it('treats two entities with the same ID as equal regardless of props', () => {
      const sharedId = new UniqueEntityID();
      const first = DummyEntity.create({ name: 'Alpha' }, sharedId);
      const second = DummyEntity.create({ name: 'Beta' }, sharedId);
      const other = DummyEntity.create({ name: 'Alpha' });

      expect(first.equals(first)).toBe(true);
      expect(first.equals(second)).toBe(true);
      expect(first.equals(other)).toBe(false);
      expect(first.equals(undefined)).toBe(false);
    });
  });

  describe('AggregateRoot', () => {
    it('records and clears domain events', () => {
      const aggregate = DummyAggregate.create({ name: 'World Cup' });

      expect(aggregate.domainEvents).toHaveLength(1);
      expect(aggregate.domainEvents[0]?.getAggregateId().equals(aggregate.id)).toBe(true);

      aggregate.clearEvents();
      expect(aggregate.domainEvents).toHaveLength(0);
    });
  });

  describe('ValueObject', () => {
    it('compares equality deeply by structural value regardless of key order', () => {
      const colorA = ColorValueObject.create({ hex: '#ff0000', rgb: [255, 0, 0] });
      const colorB = ColorValueObject.create({ rgb: [255, 0, 0], hex: '#ff0000' });
      const colorC = ColorValueObject.create({ hex: '#00ff00', rgb: [0, 255, 0] });

      expect(colorA.equals(colorB)).toBe(true);
      expect(colorA.equals(colorC)).toBe(false);
      expect(colorA.equals(undefined)).toBe(false);
    });

    it('handles self-equality, dates, mismatched array lengths, and different key counts', () => {
      class MetadataVO extends ValueObject<Record<string, unknown>> {
        static create(props: Record<string, unknown>): MetadataVO {
          return new MetadataVO(props);
        }
      }

      const date = new Date('2026-12-21T00:00:00.000Z');
      const voA = MetadataVO.create({ at: date, tags: ['a', 'b'] });
      const voSame = MetadataVO.create({ at: new Date(date.getTime()), tags: ['a', 'b'] });
      const voDiffArray = MetadataVO.create({ at: date, tags: ['a'] });
      const voExtraKey = MetadataVO.create({ at: date, tags: ['a', 'b'], extra: true });

      expect(voA.equals(voA)).toBe(true);
      expect(voA.equals(voSame)).toBe(true);
      expect(voA.equals(voDiffArray)).toBe(false);
      expect(voA.equals(voExtraKey)).toBe(false);
    });
  });
});
