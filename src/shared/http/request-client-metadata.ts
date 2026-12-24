import type { Request } from 'express';

export interface RequestClientMetadata {
  readonly userAgent: string | null;
  readonly ipAddress: string | null;
}

export function extractRequestClientMetadata(request: Request): RequestClientMetadata {
  const userAgentHeader = request.headers['user-agent'];

  return {
    userAgent: typeof userAgentHeader === 'string' ? userAgentHeader : null,
    ipAddress: request.ip ?? null,
  };
}
