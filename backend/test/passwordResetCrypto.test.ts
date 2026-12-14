import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createPasswordResetOtp,
  createPasswordResetToken,
  hashPasswordResetValue,
  matchesPasswordResetHash,
} from '../src/services/passwordResetCrypto';

test('reset OTPs are six-digit decimal strings', () => {
  for (let i = 0; i < 100; i += 1) {
    assert.match(createPasswordResetOtp(), /^\d{6}$/);
  }
});

test('reset token has sufficient random entropy', () => {
  assert.equal(Buffer.from(createPasswordResetToken(), 'base64url').length, 32);
});

test('reset hashes are account- and purpose-bound and compare safely', () => {
  const hash = hashPasswordResetValue('user-1', 'otp', '012345', 'test-secret');

  assert.equal(hash.length, 64);
  assert.equal(
    matchesPasswordResetHash(hash, hashPasswordResetValue('user-1', 'otp', '012345', 'test-secret')),
    true
  );
  assert.equal(
    matchesPasswordResetHash(hash, hashPasswordResetValue('user-2', 'otp', '012345', 'test-secret')),
    false
  );
  assert.equal(
    matchesPasswordResetHash(hash, hashPasswordResetValue('user-1', 'token', '012345', 'test-secret')),
    false
  );
  assert.equal(matchesPasswordResetHash(hash, 'malformed'), false);
});
