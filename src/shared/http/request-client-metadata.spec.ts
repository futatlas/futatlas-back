import { extractRequestClientMetadata } from '@shared/http/request-client-metadata.js';
import type { Request } from 'express';

describe('extractRequestClientMetadata', () => {
  it('extracts userAgent and ipAddress when present on the request', () => {
    const httpRequest = {
      headers: { 'user-agent': 'Mozilla/5.0' },
      ip: '127.0.0.1',
    } as unknown as Request;

    expect(extractRequestClientMetadata(httpRequest)).toEqual({
      userAgent: 'Mozilla/5.0',
      ipAddress: '127.0.0.1',
    });
  });

  it('falls back to null when user-agent header or ip is absent', () => {
    const httpRequest = {
      headers: {},
      ip: undefined,
    } as unknown as Request;

    expect(extractRequestClientMetadata(httpRequest)).toEqual({
      userAgent: null,
      ipAddress: null,
    });
  });
});
