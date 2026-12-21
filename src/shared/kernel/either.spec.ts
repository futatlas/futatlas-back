import { describe, expect, it } from 'vitest';
import { type Either, Left, Right, left, right } from '@shared/kernel/either.js';

describe('Either', () => {
  it('creates a Left value and narrows type with isLeft/isRight', () => {
    const result: Either<string, number> = left('failure');

    expect(result).toBeInstanceOf(Left);
    expect(result.isLeft()).toBe(true);
    expect(result.isRight()).toBe(false);

    if (result.isLeft()) {
      expect(result.value).toBe('failure');
    }
  });

  it('creates a Right value and narrows type with isLeft/isRight', () => {
    const result: Either<string, number> = right(42);

    expect(result).toBeInstanceOf(Right);
    expect(result.isRight()).toBe(true);
    expect(result.isLeft()).toBe(false);

    if (result.isRight()) {
      expect(result.value).toBe(42);
    }
  });
});
