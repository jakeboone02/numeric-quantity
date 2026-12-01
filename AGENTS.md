# AGENTS.md

This file provides guidance to AI coding agents when working with code in this repository.

## Project Overview

numeric-quantity is a TypeScript library that converts human-readable numeric strings to numbers — an enhanced `parseFloat`. It handles plain numbers, fractions, mixed numbers, vulgar fraction characters, Roman numerals, and non-ASCII decimal digits from 70+ Unicode scripts.

## Commands

- **Build:** `bun run build` (tsdown → ESM, CJS, UMD)
- **Test:** `bun test` (Bun test runner; 100% coverage threshold)
- **Test single file:** `bun test src/index.test.ts`
- **Test watch:** `bun test --watch`
- **Lint:** `bun run lint` (oxlint)
- **Format:** `bun run fmt` (oxfmt)
- **Type-check:** `bunx tsc`
- **All checks:** `bun run check:all` (`lib-tools check`)
- **Docs:** `bun run docs` (TypeDoc)

## Shared tooling (`lib-tools`)

CI workflows, base configs, check scripts, and the Renovate preset are shared with the sibling libraries (numeric-quantity, format-quantity, parse-ingredient) via `@jakeboone02/lib-tools`. It is installed from `github:jakeboone02/lib-tools` and is not on npm; the source usually lives at `../lib-tools`.

- `.github/workflows/*.yml` are thin callers of `lib-tools`'s reusable workflows. Change CI behavior in `lib-tools`, not here. Do not rename `publish.yml`: npm trusted publishing (OIDC) validates the caller's filename.
- `bun run check:all` runs `lib-tools check`: fmt, lint, `tsc -p` for each `lib-tools.tsc` entry in `package.json`, build, test, attw, publint, and docs. CI runs `lib-tools check --ci`, which checks formatting instead of fixing it and skips docs.
- `tsconfig.json`, `.oxlintrc.json`, and `oxfmt.config.mts` extend shared bases. Keep only repo-specific settings here (`target`/`lib`/`include`, `ignorePatterns`). `oxfmt.config.mts` must stay `.mts` because the package is CommonJS.
- TypeDoc's GA and README-H1 plugins come from `lib-tools`.
- `@arethetypeswrong/cli`, `publint`, and `pkg-pr-new` are `lib-tools` deps. Don't re-add them here.
- Dependencies are updated by Renovate (`renovate.json` → `default.json` in `lib-tools`), not Dependabot.
- A change that belongs in all three repos should go into `lib-tools`, not be copied here.

## Architecture

All source lives in `src/`. The library exports three public APIs from `src/index.ts`:

- `numericQuantity()` — core parser (`src/numericQuantity.ts`). Normalizes Unicode digits, strips formatting, then matches against regex patterns for integers, decimals, fractions, mixed numbers, and scientific notation. Returns `NaN` on invalid input. Accepts an options object for Roman numeral parsing and verbose output.
- `isNumericQuantity()` — boolean wrapper (`src/isNumericQuantity.ts`)
- `parseRomanNumerals()` — standalone Roman numeral parser (`src/parseRomanNumerals.ts`)

Supporting files:

- `src/constants.ts` — regex patterns, Unicode digit range table, default options
- `src/types.ts` — TypeScript types and interfaces

`src/index.ts` deliberately re-exports _all_ of `src/constants.ts` (`export * from './constants'`). Those exports are **frozen public API** consumed by downstream packages (`format-quantity`, `parse-ingredient`, and others). Do not trim the public surface.

`numericRegex` and `numericRegexWithTrailingInvalid` are two hand-maintained literals that must stay in sync — they differ **only** in the tail (`$` vs. `(\s*[^.\d/].*)?`). A test in `src/index.test.ts` asserts this; keep it passing rather than editing one pattern in isolation.

## Testing

Tests use `bun:test` (import from `'bun:test'`). Test data fixtures are in `src/numericQuantityTests.ts` — add new test cases there rather than inline in the test file. Coverage must stay at 100% (note: Bun reports line/function coverage only, not branch, so 100% is a floor rather than a proof).

## Code Style

- 2-space indentation, single quotes, semicolons, ES5 trailing commas
- Arrow parens: avoid when possible
- Oxfmt handles formatting
- Oxlint handles linting
- Strict TypeScript (`isolatedModules`, `isolatedDeclarations` enabled)

## Build Output

Dual-package ESM + CJS with a UMD bundle. Targets ES2021 (standard) and ES2017 (legacy ESM for Webpack 4). Only `dist/` is published.
