export const PIN_STORAGE_KEY = 'marketplaza_transaction_pin';
const PIN_SALT = 'marketplaza_shield_v2_salt_';

/**
 * Standard SHA-256 implementation in pure TypeScript for synchronous cryptographic hashing.
 * Ensures 4-digit financial transaction PINs are NEVER stored in cleartext in localStorage.
 */
function sha256Sync(ascii: string): string {
  function rightRotate(value: number, amount: number) {
    return (value >>> amount) | (value << (32 - amount));
  }

  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let result = '';

  const words: number[] = [];
  const asciiBitLength = ascii.length * 8;

  let hash = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ];

  const k = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  let i = 0;
  for (i = 0; i < ascii.length; i++) {
    const code = ascii.charCodeAt(i);
    words[i >> 2] |= code << ((3 - (i % 4)) * 8);
  }

  words[asciiBitLength >> 5] |= 0x80 << ((3 - ((asciiBitLength >> 3) % 4)) * 8);
  words[(((asciiBitLength + 64) >> 9) << 4) + 15] = asciiBitLength;

  const w: number[] = new Array(64);
  for (let j = 0; j < words.length; j += 16) {
    const oldHash = [...hash];

    for (let kIdx = 0; kIdx < 64; kIdx++) {
      let wK: number;
      if (kIdx < 16) {
        wK = words[j + kIdx] || 0;
      } else {
        const gamma0 = rightRotate(w[kIdx - 15], 7) ^ rightRotate(w[kIdx - 15], 18) ^ (w[kIdx - 15] >>> 3);
        const gamma1 = rightRotate(w[kIdx - 2], 17) ^ rightRotate(w[kIdx - 2], 19) ^ (w[kIdx - 2] >>> 10);
        wK = ((w[kIdx - 16] + gamma0) | 0) + ((w[kIdx - 7] + gamma1) | 0);
      }
      w[kIdx] = wK | 0;

      const s1 = rightRotate(hash[4], 6) ^ rightRotate(hash[4], 11) ^ rightRotate(hash[4], 25);
      const ch = (hash[4] & hash[5]) ^ (~hash[4] & hash[6]);
      const temp1 = (((hash[7] + s1) | 0) + ((ch + k[kIdx]) | 0) + w[kIdx]) | 0;
      const s0 = rightRotate(hash[0], 2) ^ rightRotate(hash[0], 13) ^ rightRotate(hash[0], 22);
      const maj = (hash[0] & hash[1]) ^ (hash[0] & hash[2]) ^ (hash[1] & hash[2]);
      const temp2 = (s0 + maj) | 0;

      hash[7] = hash[6];
      hash[6] = hash[5];
      hash[5] = hash[4];
      hash[4] = (hash[3] + temp1) | 0;
      hash[3] = hash[2];
      hash[2] = hash[1];
      hash[1] = hash[0];
      hash[0] = (temp1 + temp2) | 0;
    }

    for (let kIdx = 0; kIdx < 8; kIdx++) {
      hash[kIdx] = (hash[kIdx] + oldHash[kIdx]) | 0;
    }
  }

  for (let kIdx = 0; kIdx < 8; kIdx++) {
    for (let bit = 3; bit >= 0; bit--) {
      const byteVal = (hash[kIdx] >> (bit * 8)) & 255;
      result += byteVal.toString(16).padStart(2, '0');
    }
  }

  return result;
}

export function hashPin(pin: string): string {
  return sha256Sync(`${PIN_SALT}${pin}`);
}

/**
 * Checks if the user has explicitly created a transaction PIN.
 */
export function hasUserSetPin(): boolean {
  try {
    const saved = localStorage.getItem(PIN_STORAGE_KEY);
    return Boolean(saved && (saved.length === 64 || /^\d{4}$/.test(saved)));
  } catch (e) {
    console.error('Error checking transaction PIN status', e);
    return false;
  }
}

/**
 * Gets the stored transaction PIN status. Returns null if none is configured.
 * Defense-in-depth: Never returns the raw cleartext PIN.
 */
export function getStoredPin(): string | null {
  try {
    const saved = localStorage.getItem(PIN_STORAGE_KEY);
    if (saved) {
      // If legacy cleartext exists, migrate immediately to hash
      if (/^\d{4}$/.test(saved)) {
        setStoredPin(saved);
      }
      return '****'; // Masked representation
    }
  } catch (e) {
    console.error('Error reading transaction PIN from storage', e);
  }
  return null;
}

/**
 * Sets and persists a new 4-digit transaction PIN as a salted SHA-256 hash.
 */
export function setStoredPin(pin: string): boolean {
  if (!/^\d{4}$/.test(pin)) {
    return false;
  }
  try {
    const hashed = hashPin(pin);
    localStorage.setItem(PIN_STORAGE_KEY, hashed);
    return true;
  } catch (e) {
    console.error('Error saving transaction PIN to storage', e);
    return false;
  }
}

/**
 * Verifies if the entered PIN matches the stored salted SHA-256 hash.
 */
export function verifyPin(inputPin: string): boolean {
  if (!/^\d{4}$/.test(inputPin)) {
    return false;
  }
  try {
    const saved = localStorage.getItem(PIN_STORAGE_KEY);
    if (!saved) {
      return false;
    }
    // Backward compatibility: If legacy cleartext exists, compare & migrate to hash
    if (/^\d{4}$/.test(saved)) {
      const matches = inputPin === saved;
      if (matches) {
        setStoredPin(inputPin);
      }
      return matches;
    }
    // Salted SHA-256 comparison
    return hashPin(inputPin) === saved;
  } catch (e) {
    console.error('Error verifying transaction PIN', e);
    return false;
  }
}

/**
 * Resets or clears the PIN storage.
 */
export function removeStoredPin(): void {
  try {
    localStorage.removeItem(PIN_STORAGE_KEY);
  } catch (e) {
    console.error('Error removing transaction PIN', e);
  }
}
