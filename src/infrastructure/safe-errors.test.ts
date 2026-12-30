import { afterAll, beforeAll, expect, it } from "vitest";
import { withSafeErrors } from "./safe-errors";
import { createTestDatabase } from "./testing";

let test: Awaited<ReturnType<typeof createTestDatabase>>;
beforeAll(async () => {
  test = await createTestDatabase();
});
afterAll(() => test.close());

const everythingIn = (error: unknown): string =>
  error instanceof Error
    ? `${error.stack} ${JSON.stringify(error)} ${everythingIn(error.cause)}`
    : "";

it("a failed query says the reason, but no names and no hashes", async () => {
  /* PostgreSQL cannot save the character 0. */
  const values = { passwordHash: "secret-hash", name: "Sample\0Name" };
  const create = (store: typeof test.accounts) =>
    store
      .create({
        ...{ username: "sample.name", role: "user", isSetUp: true, timeZone: "Asia/Dubai" },
        ...{ joined: "2026-06-01", recoveryHash: "recovery-hash", ...values },
      })
      .catch((error: unknown) => error);

  expect(everythingIn(await create(test.accounts))).toMatch("sample.name");
  const error = await create(withSafeErrors(test.accounts));
  expect(error).toBeInstanceOf(Error);
  expect((error as Error).message).toMatch(/^Database error/);
  expect(everythingIn(error)).not.toMatch(/sample\.name|hash|params/i);
});

it("other results and problems stay as they are", async () => {
  const problem = new Error("Only an admin can do this.");
  const safe = withSafeErrors({
    count: 3,
    fail: () => Promise.reject(problem),
    find: async () => "found",
  });
  expect(safe.count).toBe(3);
  expect(await safe.find()).toBe("found");
  await expect(safe.fail()).rejects.toBe(problem);
});
