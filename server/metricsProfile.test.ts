import test from 'node:test';
import assert from 'node:assert/strict';
import { getRequestProfile } from './metrics';

test('getRequestProfile : profil élève/professeur ou inconnu', () => {
  assert.deepEqual(
    getRequestProfile({
      user: { id: 'u1', role: 'student', lycee: 'Lycée Ibn Sina', ville: 'Rabat' },
    } as any),
    { userId: 'u1', role: 'student', lycee: 'Lycée Ibn Sina', ville: 'Rabat' }
  );
  assert.deepEqual(
    getRequestProfile({
      user: { id: 'u2', role: 'teacher', lycee: 'Lycée Al Massira', ville: 'Casablanca' },
    } as any),
    { userId: 'u2', role: 'teacher', lycee: 'Lycée Al Massira', ville: 'Casablanca' }
  );
  assert.deepEqual(getRequestProfile({} as any), { role: 'unknown' });
  assert.deepEqual(
    getRequestProfile({ user: { role: 'root', lycee: '  ', ville: '' } } as any),
    { role: 'unknown' }
  );
});
