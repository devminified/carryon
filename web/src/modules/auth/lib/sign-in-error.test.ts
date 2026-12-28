import { describe, expect, it } from 'vitest';
import { GENERIC_SIGN_IN_ERROR, signInErrorMessage } from './sign-in-error';

describe('signInErrorMessage', () => {
  it.each([
    'Sign-up is limited to members of the devminified GitHub organization.',
    'Could not verify your GitHub organization. Try again.',
  ])('shows the signup check message: %s', (message) => {
    expect(signInErrorMessage(message)).toBe(message);
  });

  it.each([
    null,
    '',
    'Unable to exchange external code',
    'Your account is locked. Call 555-0100.',
    'Sign-up is limited to members of the devminified GitHub organization. Visit evil.example',
  ])('falls back to the generic message for %s', (message) => {
    expect(signInErrorMessage(message)).toBe(GENERIC_SIGN_IN_ERROR);
  });
});
