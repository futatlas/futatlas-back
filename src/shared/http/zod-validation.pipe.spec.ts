import { HttpException, HttpStatus } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { ZodValidationPipe } from '@shared/http/zod-validation.pipe.js';

const sampleSchema = z.object({
  name: z.string().min(3),
  capacity: z.coerce.number().int().positive(),
});

describe('ZodValidationPipe', () => {
  it('returns parsed and coerced data when payload is valid', () => {
    const pipe = new ZodValidationPipe(sampleSchema);
    const result = pipe.transform({ name: 'Centenario', capacity: '60235' });

    expect(result).toEqual({ name: 'Centenario', capacity: 60235 });
  });

  it('throws a 400 HttpException with VALIDATION_ERROR and issue details when invalid', () => {
    const pipe = new ZodValidationPipe(sampleSchema);

    try {
      pipe.transform({ name: 'AB', capacity: -5 });
      expect.unreachable('Expected ZodValidationPipe to throw');
    } catch (error) {
      expect(error).toBeInstanceOf(HttpException);
      const httpError = error as HttpException;
      expect(httpError.getStatus()).toBe(HttpStatus.BAD_REQUEST);
      expect(httpError.getResponse()).toMatchObject({
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: expect.arrayContaining([
          expect.objectContaining({ field: 'name' }),
          expect.objectContaining({ field: 'capacity' }),
        ]),
      });
    }
  });

  it('uses "root" as field when root payload fails validation', () => {
    const pipe = new ZodValidationPipe(sampleSchema);

    try {
      pipe.transform('not-an-object');
      expect.unreachable('Expected ZodValidationPipe to throw');
    } catch (error) {
      const httpError = error as HttpException;
      expect(httpError.getResponse()).toMatchObject({
        details: [expect.objectContaining({ field: 'root' })],
      });
    }
  });
});
