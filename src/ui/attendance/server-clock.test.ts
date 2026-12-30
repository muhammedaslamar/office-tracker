import { expect, it } from "vitest";
import { createServerClock } from "./server-clock";

it("counts on, also when an older page is shown again", () => {
  let device = 5_000;
  const clock = createServerClock(() => device);
  clock.set(1_000_000);
  device += 120_000;
  expect(clock.now()).toBe(1_120_000);
  clock.set(1_000_000);
  expect(clock.now()).toBe(1_120_000);
  clock.set(1_121_000);
  expect(clock.now()).toBe(1_121_000);
});
