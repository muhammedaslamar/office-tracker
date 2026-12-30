import { createHash, randomInt } from "node:crypto";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import type { Secrets } from "@/application/ports";

/** Without 0, O, 1, I and L, which look the same on many phones. */
const LETTERS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const GROUP = 4;

/**
 * Passwords use scrypt, which is slow on purpose. Codes are random and long, nobody can guess them,
 * so a fast hash is enough for them.
 */
export const secrets: Secrets = {
  hashPassword,
  verifyPassword: (password, hash) => verifyPassword({ password, hash }),
  hashCode: (code) =>
    createHash("sha256")
      .update(code.toUpperCase().replace(/[^A-Z0-9]/g, ""))
      .digest("hex"),
  makeCode: (groups) =>
    Array.from({ length: groups }, () =>
      Array.from({ length: GROUP }, () => LETTERS[randomInt(LETTERS.length)]).join(""),
    ).join("-"),
};
