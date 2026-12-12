/* eslint-disable @typescript-eslint/no-explicit-any */
// Typed facades over the framework-agnostic JS modules in /lib (shared with the node:test suite).
import { getReport as rawGetReport } from "../../lib/github.js";
import { enrich as rawEnrich } from "../../lib/intelligence.js";

export type Progress = (stage: string, payload: Record<string, unknown>) => void;
export const getReport = rawGetReport as unknown as (login: string, token: string, onProgress: Progress) => Promise<any>;
export const enrich = rawEnrich as unknown as (report: any) => Promise<any>;
