import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/current-user";
import { withRoute } from "@/lib/http/api";
import { sweepOverdueInquiries } from "@/lib/services/inquiries";

/**
 * Sapu pengajuan yang tidak direspons agen dalam 24 jam (K2).
 *
 * Produksi: panggil dengan `Authorization: Bearer <CRON_SECRET>` (atau
 * `x-cron-secret`) dari penjadwal eksternal, mis. cron Vercel/GitHub Actions.
 * Tanpa `CRON_SECRET`, hanya admin yang sudah login yang boleh memicu —
 * berguna untuk pengujian manual.
 */
function tokenMatches(token, secret) {
  if (!token || !secret) return false;
  const given = Buffer.from(token);
  const expected = Buffer.from(secret);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

async function handle(request) {
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.toLowerCase().startsWith("bearer ")
    ? authorization.slice(7)
    : (request.headers.get("x-cron-secret") ?? "");

  let allowed = false;
  if (secret) {
    allowed = tokenMatches(token, secret);
  } else {
    const user = await getCurrentUser();
    allowed = user?.role === "admin";
  }

  if (!allowed) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Penjadwal tidak berwenang." } },
      { status: 401 },
    );
  }

  const result = await sweepOverdueInquiries();
  return NextResponse.json({ data: result });
}

export const GET = withRoute(handle);
export const POST = withRoute(handle);
