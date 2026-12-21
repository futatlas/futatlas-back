export type DomainErrorKind =
  | 'VALIDATION'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'UNPROCESSABLE'
  | 'INTERNAL';

export type DomainErrorParams = Record<string, string | number | boolean>;

export interface DomainErrorDetail {
  readonly field?: string;
  readonly message: string;
  readonly code?: string;
}

export interface DomainErrorProps {
  readonly code: string;
  readonly message: string;
  readonly kind: DomainErrorKind;
  readonly params?: DomainErrorParams;
  readonly details?: readonly DomainErrorDetail[];
}

export abstract class DomainError extends Error {
  readonly code: string;
  readonly kind: DomainErrorKind;
  readonly params?: DomainErrorParams;
  readonly details?: readonly DomainErrorDetail[];

  protected constructor(props: DomainErrorProps) {
    super(props.message);
    this.name = new.target.name;
    this.code = props.code;
    this.kind = props.kind;
    this.params = props.params;
    this.details = props.details;
  }
}
