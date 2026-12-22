import type { GolfTest } from "../../../shared/games/codegolf";
import { judge, type Verdict } from "./judge";

self.onmessage = async ({ data }: MessageEvent<{ code: string; tests: GolfTest[] }>) => {
  let verdict: Verdict;
  try {
    verdict = await judge(data.code, data.tests);
  } catch (error) {
    verdict = { passed: false, results: [], compileError: { message: String(error) } };
  }
  self.postMessage(verdict);
};
