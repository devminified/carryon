// Test-only stand-in for the Supabase query builder: every filter chains,
// and awaiting it yields whatever `reply` returns for the calls made.

export type Call = { method: string; args: unknown[] };

export function fakeDb(
  reply: (calls: Call[]) => Record<string, unknown>,
) {
  return () => {
    const calls: Call[] = [];
    const query: unknown = new Proxy({}, {
      get(_target, method: string) {
        if (method === "then") {
          return (resolve: (v: unknown) => void) =>
            resolve({ data: null, error: null, ...reply(calls) });
        }
        return (...args: unknown[]) => {
          calls.push({ method, args });
          return query;
        };
      },
    });
    // deno-lint-ignore no-explicit-any
    return { from: () => (calls.length = 0, query) } as any;
  };
}
