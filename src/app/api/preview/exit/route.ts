/**
 * GET|POST /api/preview/exit/?redirect=/path/: leave Draft Mode and go back to the public page. No token
 * needed (turning preview off is always safe); the redirect must be a site-relative path.
 */
import { draftMode } from "next/headers";
import { isSafePath } from "@/lib/preview-token";

export const dynamic = "force-dynamic";

async function exit(req: Request) {
  (await draftMode()).disable();
  const target = new URL(req.url).searchParams.get("redirect") ?? "/";
  return new Response(null, { status: 303, headers: { location: isSafePath(target) ? target : "/", "cache-control": "no-store" } });
}

export const GET = exit;
export const POST = exit;
