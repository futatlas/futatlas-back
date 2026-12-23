import { InvalidEmailError } from '@modules/iam/domain/errors/iam.errors.js';
import { Email } from '@modules/iam/domain/value-objects/email.vo.js';

describe('Email ValueObject', () => {
  it('normalizes whitespace and casing for valid emails', () => {
    const result = Email.create('  Coach.Silva@FutAtlas.DEV  ');

    expect(result.isRight()).toBe(true);
    if (result.isRight()) {
      expect(result.value.value).toBe('coach.silva@futatlas.dev');
      expect(result.value.toString()).toBe('coach.silva@futatlas.dev');
    }
  });

  it('compares two Email value objects structurally after normalization', () => {
    const a = Email.create('ADMIN@futatlas.dev');
    const b = Email.create('admin@futatlas.dev');

    expect(a.isRight() && b.isRight()).toBe(true);
    if (a.isRight() && b.isRight()) {
      expect(a.value.equals(b.value)).toBe(true);
    }
  });

  it.each(['', '   ', 'invalid', 'missing-domain@', '@missing-local.com', 'a b@c.com', 'a@b'])(
    'rejects invalid email "%s"',
    (raw) => {
      const result = Email.create(raw);

      expect(result.isLeft()).toBe(true);
      if (result.isLeft()) {
        expect(result.value).toBeInstanceOf(InvalidEmailError);
        expect(result.value.code).toBe('IAM_INVALID_EMAIL');
      }
    },
  );

  it('rejects emails longer than 255 characters', () => {
    const oversized = `${'a'.repeat(245)}@futatlas.dev`;
    const result = Email.create(oversized);

    expect(result.isLeft()).toBe(true);
  });

  it('reconstitutes an already validated email from persistence', () => {
    const reconstitutedEmail = Email.reconstitute('persisted@futatlas.dev');

    expect(reconstitutedEmail.value).toBe('persisted@futatlas.dev');
  });
});
