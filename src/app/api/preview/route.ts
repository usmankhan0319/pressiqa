/**
 * GET /api/preview/?token=<t>&redirect=<path>: the backend's preview endpoint (which checks the admin's
 * session and permission) redirects here with a short-lived signed token. A valid token turns on Draft
 * Mode for this browser and sends it to the page. See src/lib/preview-token.ts.
 */
import { draftMode } from "next/headers";
import { verifyPreviewToken } from "@/lib/preview-token";

export const dynamic = "force-dynamic";

const noStore = { "cache-control": "no-store" };

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const token = params.get("token");
  const redirect = params.get("redirect");
  if (!token || !redirect) return Response.json({ error: "token and redirect are required." }, { status: 400, headers: noStore });

  const result = verifyPreviewToken(token, redirect, process.env.PREVIEW_SECRET);
  if (!result.ok) {
    if (result.reason === "config") {
      console.error("[preview] PREVIEW_SECRET is missing or shorter than 32 characters");
      return Response.json({ error: "Preview is not configured." }, { status: 500, headers: noStore });
    }
    if (result.reason === "path" || result.reason === "malformed") {
      return Response.json({ error: "Invalid preview link." }, { status: 400, headers: noStore });
    }
    return Response.json({ error: "Preview link is invalid or has expired." }, { status: 401, headers: noStore });
  }

  (await draftMode()).enable();
  return new Response(null, { status: 307, headers: { location: result.claims.path, ...noStore } });
}
