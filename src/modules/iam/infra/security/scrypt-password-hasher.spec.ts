import { ScryptPasswordHasher } from '@modules/iam/infra/security/scrypt-password-hasher.js';

describe('ScryptPasswordHasher', () => {
  const passwordHasher = new ScryptPasswordHasher();

  it('hashes a password with a unique salt and verifies the matching plaintext', async () => {
    const firstHash = await passwordHasher.hash('SuperSecret#2026');
    const secondHash = await passwordHasher.hash('SuperSecret#2026');

    expect(firstHash).not.toBe('SuperSecret#2026');
    expect(firstHash).not.toBe(secondHash);
    expect(await passwordHasher.verify('SuperSecret#2026', firstHash)).toBe(true);
    expect(await passwordHasher.verify('WrongPassword#2026', firstHash)).toBe(false);
  });

  it('returns false for malformed or truncated password hashes', async () => {
    expect(await passwordHasher.verify('any-password', 'invalid-format')).toBe(false);
    expect(await passwordHasher.verify('any-password', 'bcrypt$salt$key')).toBe(false);
    expect(await passwordHasher.verify('any-password', 'scrypt$$key')).toBe(false);
    expect(await passwordHasher.verify('any-password', 'scrypt$abcd$1234')).toBe(false);
  });
});
