/**
 * The readable part of whatever was thrown.
 *
 * Supabase does not throw `Error`. It throws a plain object carrying a
 * `message`, so the usual `err instanceof Error` test misses it and every
 * caller fell back to its own vague sentence. One of them stringified the
 * object instead, which is how a wrong room code came to say
 * "Couldn't join: [object Object]" rather than telling anyone the code
 * was wrong.
 *
 * Returns an empty string when there is nothing worth showing, so callers
 * can put their own sentence after `||`.
 */
export function errorText(err: unknown): string {
  if (!err) return "";
  if (typeof err === "string") return err;
  if (err instanceof Error) return err.message;
  if (typeof err === "object" && "message" in err) {
    const m = (err as { message?: unknown }).message;
    if (typeof m === "string") return m;
  }
  return "";
}
