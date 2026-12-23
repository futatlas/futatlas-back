import type { PasswordHasher } from '@modules/iam/domain/services/password-hasher.js';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);

const HASH_ALGORITHM_PREFIX = 'scrypt';
const SALT_BYTE_LENGTH = 16;
const DERIVED_KEY_BYTE_LENGTH = 64;
const HASH_SEGMENT_COUNT = 3;

interface ParsedPasswordHash {
  readonly saltHex: string;
  readonly derivedKeyHex: string;
}

export class ScryptPasswordHasher implements PasswordHasher {
  async hash(plainPassword: string): Promise<string> {
    const saltHex = randomBytes(SALT_BYTE_LENGTH).toString('hex');
    const derivedKeyBuffer = await this.deriveKey(plainPassword, saltHex);

    return `${HASH_ALGORITHM_PREFIX}$${saltHex}$${derivedKeyBuffer.toString('hex')}`;
  }

  async verify(plainPassword: string, passwordHash: string): Promise<boolean> {
    const parsedHash = this.parseStoredHash(passwordHash);
    if (!parsedHash) {
      return false;
    }

    const storedKeyBuffer = Buffer.from(parsedHash.derivedKeyHex, 'hex');
    const candidateKeyBuffer = await this.deriveKey(plainPassword, parsedHash.saltHex);

    if (storedKeyBuffer.length !== candidateKeyBuffer.length) {
      return false;
    }

    return timingSafeEqual(storedKeyBuffer, candidateKeyBuffer);
  }

  private async deriveKey(plainPassword: string, saltHex: string): Promise<Buffer> {
    return (await scryptAsync(plainPassword, saltHex, DERIVED_KEY_BYTE_LENGTH)) as Buffer;
  }

  private parseStoredHash(passwordHash: string): ParsedPasswordHash | null {
    const hashSegments = passwordHash.split('$');
    if (hashSegments.length !== HASH_SEGMENT_COUNT) {
      return null;
    }

    const [algorithmPrefix, saltHex, derivedKeyHex] = hashSegments;
    if (algorithmPrefix !== HASH_ALGORITHM_PREFIX || !saltHex || !derivedKeyHex) {
      return null;
    }

    return { saltHex, derivedKeyHex };
  }
}
