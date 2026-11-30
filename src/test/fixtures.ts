import examples from "./examples.json";
import type {
  ChangeRequestRow,
  Connection,
  Health,
  Lesson,
  RepoPage,
  ReviewDetail,
  ReviewRow,
  Settings,
  State,
  TestResult,
} from "../api/types";

const clone = <T>(v: unknown): T => structuredClone(v) as T;

/** The contract's own examples (src/test/examples.json, generated from openapi.yaml). Fresh copies each call. */
export const fixtures = {
  get health() { return clone<Health>(examples.getHealth); },
  get state() { return clone<State>(examples.getState); },
  get connections() { return clone<Connection[]>(examples.listConnections); },
  get createdConnection() { return clone<Connection>(examples.createConnection); },
  get testResult() { return clone<TestResult>(examples.testConnection); },
  get repoPage() { return clone<RepoPage>(examples.listConnectionRepos); },
  get reviews() { return clone<ReviewRow[]>(examples.listReviews); },
  get reviewDetail() { return clone<ReviewDetail>(examples.getReview); },
  get settings() { return clone<Settings>(examples.getSettings); },
  get lessons() { return clone<Lesson[]>(examples.listLessons); },
};

export const build = {
  cr(overrides: Partial<ChangeRequestRow> = {}): ChangeRequestRow {
    return { ...fixtures.state.queue[1]!, ...overrides };
  },
  review(overrides: Partial<ReviewRow> = {}): ReviewRow {
    return { ...fixtures.state.reviews[1]!, ...overrides };
  },
};

/** A fetch double that records requests and answers from a list of responses (last one repeats). */
export function fakeFetch(...responses: Array<Response | (() => Response) | Error>) {
  const calls: Request[] = [];
  const impl = async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = input instanceof Request ? input : new Request(input, init);
    calls.push(req);
    const r = responses[Math.min(calls.length - 1, responses.length - 1)];
    if (r instanceof Error) throw r;
    return typeof r === "function" ? r() : r!.clone();
  };
  return { impl: impl as typeof fetch, calls };
}

export const json = (status: number, body: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
