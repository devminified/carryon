// Test fake for the platform_admins table, shared by every function
// test whose code path goes through _shared/membership.ts.
export function fakePlatformAdmins(isAdmin = false) {
  return {
    select: () => ({
      eq: (_column: string, userId: string) => ({
        maybeSingle: () =>
          Promise.resolve({
            data: isAdmin ? { user_id: userId } : null,
            error: null,
          }),
      }),
    }),
  };
}
