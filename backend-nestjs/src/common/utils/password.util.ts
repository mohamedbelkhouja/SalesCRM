import * as bcryptjs from 'bcryptjs';

let nativeBcrypt: typeof import('bcrypt') | null = null;
try {
  // Prefer native C++ bcrypt so hashing/comparing does not block the event loop on low-CPU hosts
  nativeBcrypt = require('bcrypt');
} catch {
  nativeBcrypt = null;
}

const BCRYPT_ROUNDS = 10;

export async function hashPassword(plain: string): Promise<string> {
  if (nativeBcrypt) {
    return nativeBcrypt.hash(plain, BCRYPT_ROUNDS);
  }
  return bcryptjs.hash(plain, BCRYPT_ROUNDS);
}

export async function comparePassword(plain: string, hashed: string): Promise<boolean> {
  if (nativeBcrypt) {
    return nativeBcrypt.compare(plain, hashed);
  }
  return bcryptjs.compare(plain, hashed);
}
