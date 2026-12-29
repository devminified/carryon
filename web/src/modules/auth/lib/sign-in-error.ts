export const GENERIC_SIGN_IN_ERROR = 'Sign-in failed. Try again.';

// Supabase Auth returns a refused sign-up's reason in `error_description`.
// Anyone can put anything in a URL, so only the check-signup-org Edge
// Function's own messages are shown; keep these in step with that file.
const KNOWN_ERRORS = [
  /^Sign-up is limited to members of the [A-Za-z0-9-]{1,39} GitHub organization\.$/,
  /^Could not verify your GitHub organization\. Try again\.$/,
];

export function signInErrorMessage(description: string | null): string {
  if (description && KNOWN_ERRORS.some((pattern) => pattern.test(description))) {
    return description;
  }
  return GENERIC_SIGN_IN_ERROR;
}
