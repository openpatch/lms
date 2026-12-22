import type { GolfTest } from "../../../shared/games/codegolf";
import type { Verdict } from "./judge";
import JudgeWorker from "./judge-worker?worker";

/** Loading the compiler counts too, on a school tablet and school wifi. */
const LIMIT_MS = 15_000;

/**
 * Judges a program in a worker of its own, so a program that hangs the
 * compiler — waiting for input, say — can be shut down and never stops the
 * page. Aborting drops the run; the promise then stays open, unanswered.
 */
export function runTests(code: string, tests: GolfTest[], signal: AbortSignal): Promise<Verdict> {
  return new Promise((resolve) => {
    const worker = new JudgeWorker();
    const stop = () => {
      clearTimeout(timer);
      worker.terminate();
    };
    const finish = (verdict: Verdict) => {
      stop();
      resolve(verdict);
    };
    const timer = setTimeout(
      () => finish({ passed: false, results: [], timeout: true }),
      LIMIT_MS,
    );
    signal.addEventListener("abort", stop, { once: true });
    worker.onmessage = (event: MessageEvent<Verdict>) => finish(event.data);
    worker.onerror = (event) =>
      finish({
        passed: false,
        results: [],
        compileError: { message: event.message || "Worker" },
      });
    worker.postMessage({ code, tests });
  });
}
