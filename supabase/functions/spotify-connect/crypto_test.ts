import { decrypt, encrypt, hash, keyFrom, random } from './crypto.ts';
const assert = (condition: boolean) => { if (!condition) throw new Error('Assertion failed'); };
Deno.test('RFC 7636 S256 test vector and random state', async () => {
  assert(await hash('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk') === 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
  assert(/^[A-Za-z0-9_-]{43}$/.test(random()));
  assert(random() !== random());
});
Deno.test('AES-GCM binds tokens to user and purpose, rejects tampering', async () => {
  const key = await keyFrom(btoa('a'.repeat(32)));
  const ciphertext = await encrypt(key, 'secret-token', 'user-A:refresh');
  assert(await decrypt(key, ciphertext, 'user-A:refresh') === 'secret-token');
  assert(ciphertext !== await encrypt(key, 'secret-token', 'user-A:refresh'));
  for (const [value, context] of [[ciphertext, 'user-B:refresh'], [ciphertext, 'user-A:access'], [ciphertext.slice(0, -5) + 'AAAAA', 'user-A:refresh']]) {
    let rejected = false;
    try { await decrypt(key, value, context); } catch { rejected = true; }
    assert(rejected);
  }
});
