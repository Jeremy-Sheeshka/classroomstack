// Random secrets for cookies and emailed links. Only their SHA-256 is stored.
import { createHash, randomBytes } from 'node:crypto';

export const newToken = () => randomBytes(32).toString('base64url');
export const hashToken = (token: string) => createHash('sha256').update(token).digest('base64url');
export const newId = () => randomBytes(12).toString('base64url');
