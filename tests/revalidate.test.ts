import { beforeEach, describe, expect, it, vi } from "vitest";

const revalidateTag = vi.fn();
const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidateTag, revalidatePath }));

const SECRET = "r".repeat(40);
const { POST } = await import("@/app/api/revalidate/route");

function req(body: unknown, auth?: string) {
  return new Request("http://localhost:3200/api/revalidate/", {
    method: "POST",
    headers: { "content-type": "application/json", ...(auth !== undefined ? { authorization: auth } : {}) },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

beforeEach(() => {
  revalidateTag.mockReset();
  revalidatePath.mockReset();
  vi.stubEnv("REVALIDATE_SECRET", SECRET);
});

describe("POST /api/revalidate/", () => {
  it("rejects a missing or wrong secret without revalidating", async () => {
    for (const auth of [undefined, "", "Bearer ", `Bearer ${SECRET}x`, `Bearer ${"x".repeat(40)}`, SECRET, `Basic ${SECRET}`]) {
      const res = await POST(req({ tags: ["pages"], paths: [] }, auth));
      expect(res.status, String(auth)).toBe(401);
    }
    expect(revalidateTag).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("refuses to run when the secret is not configured", async () => {
    vi.stubEnv("REVALIDATE_SECRET", "");
    const res = await POST(req({ tags: ["pages"] }, "Bearer "));
    expect(res.status).toBe(500);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("calls revalidateTag for each tag (stale-while-revalidate) and revalidatePath for each path", async () => {
    const res = await POST(req({ tags: ["pages", "faqs", "pages"], paths: ["/about-us/"], immediate: false }, `Bearer ${SECRET}`));
    expect(res.status).toBe(200);
    expect(revalidateTag.mock.calls).toEqual([
      ["pages", "max"],
      ["faqs", "max"],
    ]);
    expect(revalidatePath.mock.calls).toEqual([["/about-us/"]]);
  });

  it("expires tags immediately when immediate is true", async () => {
    const res = await POST(req({ tags: ["config", "theme"], paths: [], immediate: true }, `Bearer ${SECRET}`));
    expect(res.status).toBe(200);
    expect(revalidateTag.mock.calls).toEqual([
      ["config", { expire: 0 }],
      ["theme", { expire: 0 }],
    ]);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("rejects malformed bodies with 400", async () => {
    expect((await POST(req("{not json", `Bearer ${SECRET}`))).status).toBe(400);
    expect((await POST(req({ tags: "pages" }, `Bearer ${SECRET}`))).status).toBe(400);
    expect((await POST(req({ tags: [], paths: ["//evil.com"] }, `Bearer ${SECRET}`))).status).toBe(400);
    expect(revalidateTag).not.toHaveBeenCalled();
  });
});
