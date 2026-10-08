import { api, ApiError } from "./api";

/**
 * Poll an async job until it is done. Rejects with ApiError(code = error_code)
 * when the job failed.
 */
export async function waitForJob(
  jobId: string,
  opts: { intervalMs?: number; timeoutMs?: number; signal?: AbortSignal } = {},
): Promise<void> {
  const interval = opts.intervalMs ?? 1000;
  const deadline = Date.now() + (opts.timeoutMs ?? 120_000);
  for (;;) {
    if (opts.signal?.aborted) throw new DOMException("Aborted", "AbortError");
    const job = await api.job(jobId);
    if (job.status === "done") return;
    if (job.status === "failed") throw new ApiError(200, job.error_code ?? "job_failed");
    if (Date.now() > deadline) throw new ApiError(0, "job_timeout");
    await new Promise((r) => setTimeout(r, interval));
  }
}
