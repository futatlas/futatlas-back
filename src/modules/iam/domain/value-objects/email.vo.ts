import { left, right, type Either, ValueObject } from '@shared/kernel/index.js';
import { InvalidEmailError } from '../errors/iam.errors.js';

interface EmailProps {
  value: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_EMAIL_LENGTH = 255;

export class Email extends ValueObject<EmailProps> {
  private constructor(props: EmailProps) {
    super(props);
  }

  get value(): string {
    return this.props.value;
  }

  override toString(): string {
    return this.props.value;
  }

  static create(raw: string): Either<InvalidEmailError, Email> {
    const normalized = raw.trim().toLowerCase();

    if (
      normalized.length === 0 ||
      normalized.length > MAX_EMAIL_LENGTH ||
      !EMAIL_PATTERN.test(normalized)
    ) {
      return left(new InvalidEmailError(raw));
    }

    return right(new Email({ value: normalized }));
  }

  static reconstitute(value: string): Email {
    return new Email({ value });
  }
}
