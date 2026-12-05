import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

const enable = vi.fn();
const disable = vi.fn();
vi.mock("next/headers", () => ({ draftMode: async () => ({ isEnabled: false, enable, disable }) }));

const SECRET = "p".repeat(40);
const { GET } = await import("@/app/api/preview/route");
const exit = await import("@/app/api/preview/exit/route");
const { signPreviewToken } = await import("@/lib/preview-token");

const inFive = () => Math.floor(Date.now() / 1000) + 300;
const url = (token: string, redirect: string) =>
  new Request(`http://localhost:3200/api/preview/?token=${encodeURIComponent(token)}&redirect=${encodeURIComponent(redirect)}`);

beforeEach(() => {
  enable.mockReset();
  disable.mockReset();
  vi.stubEnv("PREVIEW_SECRET", SECRET);
});

describe("GET /api/preview/", () => {
  it("enables Draft Mode and redirects to the path for a valid token", async () => {
    const token = signPreviewToken({ exp: inFive(), path: "/about-us/", uid: "u1" }, SECRET);
    const res = await GET(url(token, "/about-us/"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("/about-us/");
    expect(enable).toHaveBeenCalledOnce();
  });

  it("accepts exp in milliseconds but rejects a signature over the raw JSON", async () => {
    const ms = signPreviewToken({ exp: Date.now() + 300_000, path: "/", uid: "u1" }, SECRET);
    expect((await GET(url(ms, "/"))).status).toBe(307);
    const json = JSON.stringify({ exp: Date.now() + 300_000, path: "/", uid: "u1" });
    const rawJson = `${Buffer.from(json).toString("base64url")}.${createHmac("sha256", SECRET).update(json).digest("base64url")}`;
    expect((await GET(url(rawJson, "/"))).status).toBe(401);
  });

  it("rejects a signature whose last character only differs in unused bits", async () => {
    const token = signPreviewToken({ exp: inFive(), path: "/a/", uid: "u1" }, SECRET);
    const last = token.at(-1)!;
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    const i = alphabet.indexOf(last);
    const sibling = alphabet[i ^ 1];
    expect((await GET(url(token.slice(0, -1) + sibling, "/a/"))).status).toBe(401);
  });

  it("rejects a tampered token with 401", async () => {
    const token = signPreviewToken({ exp: inFive(), path: "/a/", uid: "u1" }, SECRET);
    const [, sig] = token.split(".");
    const forged = `${Buffer.from(JSON.stringify({ exp: inFive(), path: "/b/", uid: "u1" })).toString("base64url")}.${sig}`;
    expect((await GET(url(forged, "/b/"))).status).toBe(401);
    const flipped = token.slice(0, -2) + (token.endsWith("AA") ? "BB" : "AA");
    expect((await GET(url(flipped, "/a/"))).status).toBe(401);
    expect((await GET(url(signPreviewToken({ exp: inFive(), path: "/a/", uid: "u1" }, "w".repeat(40)), "/a/"))).status).toBe(401);
    expect(enable).not.toHaveBeenCalled();
  });

  it("rejects an expired token with 401", async () => {
    const token = signPreviewToken({ exp: Math.floor(Date.now() / 1000) - 1, path: "/a/", uid: "u1" }, SECRET);
    expect((await GET(url(token, "/a/"))).status).toBe(401);
    expect(enable).not.toHaveBeenCalled();
  });

  it("rejects a redirect that does not match the signed path with 400", async () => {
    const token = signPreviewToken({ exp: inFive(), path: "/a/", uid: "u1" }, SECRET);
    expect((await GET(url(token, "/b/"))).status).toBe(400);
    const evil = signPreviewToken({ exp: inFive(), path: "//evil.com/", uid: "u1" }, SECRET);
    expect((await GET(url(evil, "//evil.com/"))).status).toBe(400);
    expect(enable).not.toHaveBeenCalled();
  });

  it("rejects missing parameters and malformed tokens with 400", async () => {
    expect((await GET(new Request("http://localhost:3200/api/preview/?redirect=/"))).status).toBe(400);
    expect((await GET(url("not-a-token", "/"))).status).toBe(400);
    expect(enable).not.toHaveBeenCalled();
  });

  it("refuses to enable preview when PREVIEW_SECRET is not configured", async () => {
    const token = signPreviewToken({ exp: inFive(), path: "/", uid: "u1" }, "short");
    vi.stubEnv("PREVIEW_SECRET", "short");
    expect((await GET(url(token, "/"))).status).toBe(500);
    expect(enable).not.toHaveBeenCalled();
  });
});

describe("GET /api/preview/exit/", () => {
  it("disables Draft Mode and redirects only to site-relative paths", async () => {
    let res = await exit.GET(new Request("http://localhost:3200/api/preview/exit/?redirect=%2Fblog%2F"));
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/blog/");
    res = await exit.GET(new Request("http://localhost:3200/api/preview/exit/?redirect=https%3A%2F%2Fevil.com"));
    expect(res.headers.get("location")).toBe("/");
    res = await exit.GET(new Request("http://localhost:3200/api/preview/exit/?redirect=%2F%2Fevil.com"));
    expect(res.headers.get("location")).toBe("/");
    expect(disable).toHaveBeenCalledTimes(3);
  });
});
