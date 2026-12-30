import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier";

/** Stops an import that breaks the structure in docs/architecture.md. */
const layer = (folder, forbidden, message) => ({
  files: [`src/${folder}/**/*.{ts,tsx}`],
  rules: {
    "no-restricted-imports": [
      "error",
      { patterns: [{ regex: `^(${forbidden.join("|")})`, message }] },
    ],
  },
});
const into = (...folders) => folders.map((name) => `(@/|(\\.\\./)+)${name}(/|$)`);

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  layer("domain", ["@/", "\\.\\./", "(?!\\./|vitest$)"], "The rules use nothing else."),
  layer(
    "application",
    [
      ...into("infrastructure", "app", "ui", "composition"),
      "next",
      "react",
      "drizzle-orm",
      "better-auth",
    ],
    "The actions use only the domain.",
  ),
  layer(
    "infrastructure",
    [...into("app", "ui", "composition"), "react"],
    "The infrastructure does not know the pages.",
  ),
  layer(
    "ui",
    [...into("infrastructure", "composition"), "drizzle-orm", "better-auth"],
    "Components do not reach the database.",
  ),
  layer(
    "app",
    [...into("infrastructure"), "drizzle-orm", "better-auth"],
    "Pages use the actions from composition.ts.",
  ),
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
