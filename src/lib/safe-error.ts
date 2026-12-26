import "server-only";

/**
 * Postgrest/Postgres errors from a table insert/update/delete can describe
 * internal schema details — constraint names, RLS policy names, column
 * names — that are useful in server logs but shouldn't reach the browser.
 * Supabase Auth errors (signUp, signInWithPassword, etc.) are different:
 * those messages are already written by Supabase to be shown to end users,
 * so call sites for auth methods should keep passing `error.message`
 * straight through rather than routing it through this helper.
 */
export function safeDbErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  console.error(error);
  return fallback;
}
