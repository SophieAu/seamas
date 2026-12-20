import { createVerify, generateKeyPairSync } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { appJwt } from './githubAuth';

const { privateKey, publicKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});

describe('appJwt', () => {
  it('signs a short-lived token for the app with its private key', () => {
    const now = Date.UTC(2026, 11, 20, 12, 0, 0);

    const [header = '', payload = '', signature = ''] = appJwt('Iv1.abc', privateKey, now).split(
      '.',
    );
    const isSigned = createVerify('RSA-SHA256')
      .update(`${header}.${payload}`)
      .verify(publicKey, signature, 'base64url');

    expect(isSigned).toBe(true);
    expect(JSON.parse(Buffer.from(header, 'base64url').toString())).toEqual({
      alg: 'RS256',
      typ: 'JWT',
    });
    expect(JSON.parse(Buffer.from(payload, 'base64url').toString())).toEqual({
      iss: 'Iv1.abc',
      iat: now / 1000 - 60,
      exp: now / 1000 + 540,
    });
  });
});
