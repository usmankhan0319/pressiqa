import { NextResponse, type NextRequest } from "next/server";
import { maintenanceResponse } from "@/components/theme/maintenance";

/** Cookie Next sets while Draft Mode is on (only GET /api/preview/ with a backend-signed token turns it on). */
const DRAFT_MODE_COOKIE = "__prerender_bypass";

/**
 * Maintenance mode for public pages: visitors get a 503 page; requests carrying the Draft Mode cookie
 * (admins, via the preview flow) pass through. No session lookup happens on the website.
 */
export async function proxy(request: NextRequest) {
  const bypass = !!request.cookies.get(DRAFT_MODE_COOKIE)?.value;
  return (await maintenanceResponse(bypass)) ?? NextResponse.next();
}

export const config = {
  // Public pages only (not API, media, Next assets, favicon/robots/sitemap).
  matcher: ["/((?!api/|_next/|media/|favicon\\.ico|icon\\.svg|apple-icon\\.png|manifest\\.webmanifest|robots\\.txt|sitemap\\.xml).*)"],
};
