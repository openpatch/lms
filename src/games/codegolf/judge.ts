import { runJava } from "@online-ide/headless";
import {
  clean,
  harness,
  ruleError,
  sameOutput,
  type GolfTest,
  type RuleError,
} from "../../../shared/games/codegolf";

export interface TestResult {
  passed: boolean;
  output: string;
  /** Uncaught exception, in the compiler's words. */
  exception?: string;
  /** Gave up on it: an endless loop, as far as anyone can tell. */
  stopped?: boolean;
}

export interface Verdict {
  passed: boolean;
  /** One per test, or empty when the program did not get as far as running. */
  results: TestResult[];
  rule?: RuleError;
  compileError?: { message: string; line?: number; column?: number };
  /** The worker had to be shut down: no result within the time limit. */
  timeout?: boolean;
}

/** Scheduler steps per test; the start programs need a few hundred. */
const MAX_STEPS = 200_000;

/** Runs a program against every test. Pure compiler work: no DOM, no timer. */
export async function judge(program: string, tests: GolfTest[]): Promise<Verdict> {
  const code = clean(program);
  const rule = ruleError(code);
  if (rule) return { passed: false, results: [], rule };
  const results: TestResult[] = [];
  for (const test of tests) {
    const { source, locate } = harness(code, test.args);
    const run = await runJava(source, { maxSteps: MAX_STEPS });
    if (run.compileErrors.length > 0) {
      const { message, line, column } = run.compileErrors[0];
      return {
        passed: false,
        results: [],
        compileError: { message, ...locate(line, column) },
      };
    }
    results.push({
      passed: run.status === "ok" && sameOutput(run.output, test.expected),
      output: run.output.slice(0, 2_000),
      exception: run.exception,
      stopped: run.status === "stopped",
    });
  }
  return { passed: results.every((result) => result.passed), results };
}
