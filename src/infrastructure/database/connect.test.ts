import { afterEach, expect, it, vi } from "vitest";
import { connect } from "./connect";

afterEach(() => vi.unstubAllEnvs());

it("npm run dev does not open an online database", async () => {
  vi.stubEnv("NODE_ENV", "development");
  await expect(connect("postgres://a:b@db.example.invalid/app")).rejects.toThrow("real data");
  /* A server on this computer is fine. Nothing is opened before the first query. */
  await (await connect("postgres://a:b@localhost/app")).close();
});

it("an online database is fine for commands and for the website", async () => {
  vi.stubEnv("NODE_ENV", "production");
  await (await connect("postgres://a:b@db.example.invalid/app")).close();
});
