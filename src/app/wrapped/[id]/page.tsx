import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getDatabase } from "@netlify/database";
import DevWrapped from "@/components/DevWrapped";
import type { Report } from "@/components/types";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };

async function load(id: string): Promise<{ report: Report | null; unavailable: boolean }> {
  if (!/^[0-9a-f]{36}$/.test(id)) return { report: null, unavailable: false };
  try {
    const rows = await getDatabase().sql`SELECT report FROM wrapped_reports WHERE id = ${id}`;
    if (!rows.length) return { report: null, unavailable: false };
    return { report: { ...(rows[0].report as Report), shareId: id }, unavailable: false };
  } catch {
    return { report: null, unavailable: true };
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const { report } = await load(id);
  if (!report) return { title: "DevWrapped 2026", robots: { index: false } };

  const h = await headers();
  const forwardedHost = h.get("x-forwarded-host") || h.get("host") || "localhost:3000";
  const forwardedProto = h.get("x-forwarded-proto") || "https";
  const base = process.env.PUBLIC_URL?.replace(/\/$/, "")
    || process.env.DEPLOY_PRIME_URL?.replace(/\/$/, "")
    || process.env.URL?.replace(/\/$/, "")
    || `${forwardedProto}://${forwardedHost}`;
  const link = `${base}/wrapped/${id}`;
  const image = `${link}/opengraph-image`;
  const title = `@${report.user.login} — DevWrapped 2026`;
  const description = `${report.stats.total.toLocaleString("en-US")} contributions${report.visibility?.projects === false ? "" : ` · ${report.repos.length} projects`}. Explore the full interactive developer journey.`;

  return {
    title,
    description,
    alternates: { canonical: link },
    openGraph: { title, description, type: "website", url: link, images: [{ url: image, width: 1200, height: 630, alt: `${title} developer year in review` }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function PublicWrapped({ params }: Props) {
  const { id } = await params;
  const { report, unavailable } = await load(id);
  if (!report && !unavailable) notFound();
  return <DevWrapped initialReport={report ?? undefined} publicMode loadError={unavailable ? "Shared reports are temporarily unavailable. Please try again in a moment." : null} />;
}
