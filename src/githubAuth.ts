import { createSign } from 'node:crypto';

// GitHub allows at most 10 minutes, and recommends starting a minute early for clock drift.
const CLOCK_DRIFT_SECONDS = 60;
const LIFETIME_SECONDS = 9 * 60;

const base64Url = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');

// A JSON web token that identifies the GitHub App itself, signed with its private key.
export const appJwt = (clientId: string, privateKey: string, now = Date.now()) => {
  const seconds = Math.floor(now / 1000);
  const header = base64Url({ alg: 'RS256', typ: 'JWT' });
  const payload = base64Url({
    iss: clientId,
    iat: seconds - CLOCK_DRIFT_SECONDS,
    exp: seconds + LIFETIME_SECONDS,
  });
  const signature = createSign('RSA-SHA256')
    .update(`${header}.${payload}`)
    .sign(privateKey, 'base64url');
  return `${header}.${payload}.${signature}`;
};
