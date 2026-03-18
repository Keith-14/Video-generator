/**
 * Retries an async function up to `maxAttempts` times with exponential back-off.
 * Example: withRetry(() => s3Client.send(cmd), 3)
 */
export async function withRetry<T>(
    fn: () => Promise<T>,
    maxAttempts: number = 3,
    baseDelayMs: number = 500
): Promise<T> {
    let lastError: unknown;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            return await fn();
        } catch (err) {
            lastError = err;
            if (attempt < maxAttempts) {
                const delay = baseDelayMs * 2 ** (attempt - 1); // 500ms, 1000ms, 2000ms…
                console.warn(`[withRetry] Attempt ${attempt} failed. Retrying in ${delay}ms…`);
                await new Promise(resolve => setTimeout(resolve, delay));
            }
        }
    }

    throw lastError;
}
