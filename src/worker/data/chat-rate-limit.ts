const WINDOW_MS = 60_000;
const MAX_REQUESTS = 10;

/**
 * Atomically counts valid chat requests per authenticated account.
 * Returns false on request 11 and subsequent attempts in the same window.
 */
export async function consumeChatRateLimit(
  db: D1Database,
  userId: string,
  now = Date.now(),
): Promise<boolean> {
  const row = await db
    .prepare(
      `INSERT INTO chat_rate_limits (user_id, window_started_at, request_count)
       VALUES (?, ?, 1)
       ON CONFLICT(user_id) DO UPDATE SET
         window_started_at = CASE
           WHEN excluded.window_started_at >= chat_rate_limits.window_started_at + ?
           THEN excluded.window_started_at
           ELSE chat_rate_limits.window_started_at
         END,
         request_count = CASE
           WHEN excluded.window_started_at >= chat_rate_limits.window_started_at + ?
           THEN 1
           ELSE MIN(chat_rate_limits.request_count + 1, ?)
         END
       RETURNING request_count`,
    )
    .bind(userId, now, WINDOW_MS, WINDOW_MS, MAX_REQUESTS + 1)
    .first<{ request_count: number }>();

  return row !== null && row.request_count <= MAX_REQUESTS;
}
