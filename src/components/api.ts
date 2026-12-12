import type { Report, StageEvent } from "./types";

export type ReportRequest = { login?: string; consent: boolean; publish?: boolean; visibility?: { projects: boolean; commits: boolean; skills: boolean } };

// Reads the NDJSON stream from /api/report. Resolves with the final report or throws an Error with a user-facing message.
export async function streamReport(body: ReportRequest, onStage: (e: StageEvent) => void, signal?: AbortSignal): Promise<Report> {
  let res: Response;
  try {
    res = await fetch("/api/report", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new Error("Network problem: could not reach DevWrapped. Check your connection and retry.");
  }
  if (!res.ok || !res.body) {
    let message = `The server returned ${res.status}.`;
    try { message = (await res.json()).error || message; } catch { /* keep default */ }
    throw new Error(message);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let report: Report | null = null;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (value) buffer += decoder.decode(value, { stream: true });
      let nl: number;
      while ((nl = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 1);
        if (!line) continue;
        const event = JSON.parse(line);
        if (event.type === "stage") onStage(event);
        else if (event.type === "report") report = event.report;
        else if (event.type === "error") throw new Error(event.message);
      }
      if (done) break;
    }
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    if (e instanceof SyntaxError) throw new Error("The connection was interrupted while building your report. Please retry.");
    throw e;
  }
  if (!report) throw new Error("The connection was interrupted before the report finished. Please retry.");
  return report;
}

// Accepts "octocat", "@octocat", "github.com/octocat", "https://github.com/octocat/repo?tab=x".
export function parseGitHubInput(raw: string): { login: string } | { error: string } {
  let v = raw.trim();
  if (!v) return { error: "Enter a GitHub username or profile URL." };
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(v) || /^(www\.)?github\.com\//i.test(v)) {
    try {
      const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(v) ? v : `https://${v}`);
      if (!/^(www\.)?github\.com$/i.test(u.hostname) || !["https:", "http:"].includes(u.protocol)) return { error: "That does not look like a github.com profile URL." };
      v = u.pathname.split("/").filter(Boolean)[0] || "";
    } catch {
      return { error: "That does not look like a valid URL." };
    }
  }
  v = v.replace(/^@/, "");
  if (!/^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i.test(v)) return { error: "GitHub usernames use letters, numbers and single hyphens (max 39 characters)." };
  return { login: v };
}
