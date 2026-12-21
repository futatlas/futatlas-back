import type { PipeTransform } from '@nestjs/common';
import type z from 'zod';
import { toHttpException } from './either-http.mapper.js';
import { ValidationError } from '@shared/kernel/index.js';

export class ZodValidationPipe<TOutput> implements PipeTransform<unknown, TOutput> {
  constructor(private readonly schema: z.ZodType<TOutput>) {}

  transform(value: unknown): TOutput {
    const parsed = this.schema.safeParse(value);

    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'root',
        message: issue.message,
        code: issue.code,
      }));

      throw toHttpException(
        new ValidationError({
          code: 'VALIDATION_ERROR',
          message: 'Validation failed',
          details,
        }),
      );
    }

    return parsed.data;
  }
}
