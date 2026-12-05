/**
 * POST /api/revalidate/ (SPLIT_CONTRACT.md item 5): the backend calls this after every CMS mutation.
 *   Authorization: Bearer $REVALIDATE_SECRET
 *   { tags: string[], paths: string[], immediate: boolean }
 * `immediate` expires the tags (the next request is a blocking miss); otherwise stale-while-revalidate.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";

export const dynamic = "force-dynamic";

const noStore = { "cache-control": "no-store" };

const bodySchema = z.object({
  tags: z.array(z.string().trim().min(1).max(256)).max(200).default([]),
  paths: z.array(z.string().max(2000).regex(/^\/(?!\/)/, "Paths must start with “/”.")).max(200).default([]),
  immediate: z.boolean().default(false),
});

/** Constant-time comparison of two strings of any length (both are hashed first). */
function safeEqual(a: string, b: string) {
  const h = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(h(a), h(b));
}

export async function POST(req: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || secret.length < 32) {
    console.error("[revalidate] REVALIDATE_SECRET is missing or shorter than 32 characters");
    return Response.json({ error: "Revalidation is not configured." }, { status: 500, headers: noStore });
  }
  const auth = req.headers.get("authorization") ?? "";
  const given = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!given || !safeEqual(given, secret)) return Response.json({ error: "Unauthorized." }, { status: 401, headers: noStore });

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON." }, { status: 400, headers: noStore });
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return Response.json({ error: "Invalid body.", issues: parsed.error.issues }, { status: 400, headers: noStore });

  const { immediate } = parsed.data;
  const tags = [...new Set(parsed.data.tags)];
  const paths = [...new Set(parsed.data.paths)];
  for (const tag of tags) revalidateTag(tag, immediate ? { expire: 0 } : "max");
  for (const path of paths) revalidatePath(path);
  return Response.json({ data: { revalidated: true, tags, paths, immediate, now: Date.now() } }, { headers: noStore });
}
