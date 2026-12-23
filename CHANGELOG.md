# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/)
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [v3.3.11] - 2026-12-22

### Fixed

- [#67] With `verbose` and `bigIntOnOverflow` both set, fraction and mixed-number inputs that return a `bigint` now include the `numerator`, `denominator`, and (for mixed numbers) `whole` fields, which were previously omitted (e.g. `'9007199254740993 1/2'`).

## [v3.3.10] - 2026-12-10

### Fixed

- [#64] Input is now trimmed before currency and percentage affixes are stripped, so surrounding white space no longer breaks them (e.g. `'50% '` with `percentage: true` → `0.5`, previously `NaN`; `' -$100'` with `allowCurrency: true` → `-100`, previously `NaN`; `'50% '` with `percentage: true, allowTrailingInvalid: true` → `0.5`, previously `50`).
- [#65] With `percentage` and `allowTrailingInvalid` both set, a `%` directly after the number is now treated as the percentage suffix even when followed by other characters (e.g. `'50% abc'` → `0.5`, previously `50`). At most one `%` is stripped, so `'50%% abc'` → `0.5` with `trailingInvalid: '% abc'`.

## [v3.3.9] - 2026-11-26

### Fixed

- [#57] With `round: false`, percentages and mixed numbers are now the closest double to the exact value, divided once instead of rounded at each step (e.g. `'0.9%'` with `percentage: 'decimal'` → `0.009`, previously `0.009000000000000001`; `'1 2/3'` → `1.6666666666666667`, previously `1.6666666666666665`). This also covers operands beyond `Number.MAX_SAFE_INTEGER` in fractions and mixed numbers (e.g. `'9007199254740993/3'` → `3002399751580331`, previously `3002399751580330.5`; `'9007199254740993 1/2'` → `9007199254740994`, previously `9007199254740992`) and exponents that overflow before the division (`'1e309%'` → `1e307`, previously `Infinity`). Results may differ in the last digit from earlier versions.
- [#58] Integer percentages beyond `Number.MAX_SAFE_INTEGER` are no longer rounded before the division, regardless of `round` (e.g. `'12345678901234567891%'` → `123456789012345680`, previously `123456789012345660`).

## [v3.3.8] - 2026-11-17

### Fixed

- [#56] `round` now rounds half-up exactly from the digits as written and returns the closest double, on all paths (decimals, scientific notation, fractions, mixed numbers, percentages). Previously, floating-point scaling could round halves down (e.g. `'0.5005'` → `0.5`, now `0.501`; `'1.005'` with `round: 2` → `1`, now `1.01`) and leave error in the last digits of results (e.g. `'3 4/7'` → `3.5709999999999997`, now `3.571`; `'2/3%'` with `percentage: 'decimal'` → `0.006670000000000001`, now `0.00667`).

## [v3.3.7] - 2026-11-17

### Fixed

- Added page title to README.md.

## [v3.3.6] - 2026-11-17

### Fixed

- [#55] Decimal/scientific values with a whole part of 1e21 or more no longer drop their exponent (e.g. `'1000000000000000000000e2'` → `1e23`, previously `1e21`). Whole parts beyond `Number.MAX_SAFE_INTEGER` are no longer rounded before the fractional part is applied, so results now match `Number()` (e.g. `'9007199254740993.5'` with `round: false` → `9007199254740994`, previously `9007199254740992`).

## [v3.3.5] - 2026-11-16

### Fixed

- [#54] A superscript fraction directly following a whole number now parses as a mixed number (e.g. `'2¹⁄₂'` → `2.5`, previously `10.5`). This also applies to an ASCII slash: `'2³/4'` is now `2.75` (previously `5.75`). Plain superscripts without a slash (`'2³'` → `23`) are unchanged.

## [v3.3.4] - 2026-11-03

### Fixed

- [#52] `numericRegex` and `numericRegexWithTrailingInvalid` no longer backtrack quadratically on long whitespace runs (e.g. after a sign, or after the whole number of a mixed number). Same language, same capture groups.

## [v3.3.3] - 2026-09-24

### Fixed

- Unicode property escape regexes (`\p{Nd}`, `\p{Sc}`) are now built with the `RegExp` constructor instead of literals, fixing compatibility with older Babel regex transforms (e.g. Expo Snack).

## [v3.3.2] - 2026-09-08

### Fixed

- [#50] `numericRegex` and `numericRegexWithTrailingInvalid` no longer backtrack catastrophically on long runs of digits. Capture group 2 was an ambiguous nested quantifier (`((?:\d(?:[,_]\d|\d)*)*)`), so a failing match was exponential in the length of the digit run — `numericRegex.exec('1'.repeat(30) + '!')` took roughly 15 seconds on V8, a denial-of-service risk for consumers running either exported pattern against untrusted input. The outer quantifier is now `?`, which matches the same language with the same capture groups. `numericQuantity` itself was not affected.

## [v3.3.1] - 2026-08-26

### Fixed

- Corrected unpkg entry in package.json.

## [v3.3.0] - 2026-08-25

### Changed

- `numericQuantity` return type is now inferred from the options object: `verbose: true` yields `NumericQuantityVerboseResult`, `bigIntOnOverflow: true` yields `number | bigint`. Options typed as a plain `NumericQuantityOptions` variable now infer the full union `number | bigint | NumericQuantityVerboseResult` and must be narrowed; use `satisfies NumericQuantityOptions` instead of `: NumericQuantityOptions` to retain literal inference.
- `isNumericQuantity` accepts `unknown` instead of `string | number`.

### Fixed

- Added `"sideEffects": false` to package.json.
- `vulgarFractionsRegex` no longer matches `}`.
- `bigIntOnOverflow` now evaluates decimals, exponents, fractions, mixed numbers, and percentages exactly, rounding half-up instead of discarding the tail.
- `round` is now applied to the value as written, before percentage division, on all code paths. Previously `'1%'` and `'1.0%'` could produce different results.
- The `percentage` option now applies to Roman numeral results (e.g. `'L%'` → `0.5`).
- `verbose.trailingInvalid` is now the complete unconsumed suffix of the original input. Previously, when `decimalSeparator` was `","`, the internal separator marker could leak into it and part of the suffix could be dropped (e.g. `'10,00.,0'` reported `'&'`; it now reports `'.,0'`).
- `symbol` input returns `NaN` instead of throwing. In verbose mode, `input` is the stringified symbol (e.g. `'Symbol(1)'`).
- Input that cannot be coerced to a string (null-prototype objects, throwing `toString`/`valueOf`) returns `NaN` instead of throwing `TypeError`. In verbose mode, `input` is an empty string.
- `bigIntOnOverflow` no longer throws `RangeError` for absurdly large exponents (e.g. `'1e' + '9'.repeat(400)`). Exponents beyond ±10,000 fall back to the `number` path, yielding `Infinity`/`0`.
- `verbose.trailingInvalid` is now populated for multi-comma input when `decimalSeparator` is `','` and `allowTrailingInvalid` is `false`, matching the behavior of every other trailing-invalid path.
- Non-finite `round` values (`NaN`, `±Infinity`) are now treated as `false` (no rounding) instead of silently rounding to 0 decimal places. Negative finite values still clamp to 0.
- Very large `round` values no longer produce incorrect results. The rounding factor was built by string concatenation, so values in exponential range were misread (e.g. `round: 1e21` became `"1e1e+21"` → a factor of `10`, rounding `'1.23456'` to `1.2`). Factors beyond `Number.MAX_VALUE` now fall back to no rounding, as does a rounding operation that would overflow an otherwise finite value (e.g. `'1.5e300'` with `round: 308` returned `NaN`, now returns `1.5e300`).
- Currency and percentage affixes are now stripped in any order (e.g. `'100€%'` → `1`, matching `'50%€'`). At most one `%` is stripped, so `'50%%'` is still `NaN`.

## [v3.2.2] - 2026-06-01

### Fixed

- Loosened type restriction on `numericQuantity` input.

## [v3.2.1] - 2026-02-13

### Fixed

- Parsing of Unicode superscript/subscript fraction notation (e.g. `¹⁄₂`) now works correctly by normalizing superscript (`⁰`–`⁹`) and subscript (`₀`–`₉`) digits to ASCII before processing.

## [v3.2.0] - 2026-02-12

### Added

- [#39] `isNumericQuantity(str, options?)` function for boolean validation without parsing.
- [#39] `percentage` option to parse percentage strings (`"50%"` → `0.5` with `'decimal'`/`true`, or `50` with `'number'`).
- [#39] `allowCurrency` option to strip Unicode currency symbols (`$`, `€`, `£`, `¥`, `₹`, `₿`, etc.) from prefix or suffix.
- [#39] `verbose` option to return a detailed result object with the following fields:
  - `value` — the parsed numeric value (`NaN` if invalid).
  - `input` — the original input string.
  - `currencyPrefix` / `currencySuffix` — currency symbol(s) stripped from start/end, if any.
  - `percentageSuffix` — `true` if a `%` suffix was stripped.
  - `trailingInvalid` — trailing non-numeric characters detected in the input, if any. Populated regardless of the `allowTrailingInvalid` setting.
  - `sign` — the leading sign character (`'-'` or `'+'`), if present.
  - `whole` — the whole-number part of a mixed fraction (e.g. `1` from `"1 2/3"`).
  - `numerator` / `denominator` — fraction components (e.g. `2` and `3` from `"1 2/3"`). Always unsigned.
- [#39] Leading `+` sign support: `numericQuantity('+42')` now returns `42` instead of `NaN`. Works with all input forms including fractions (`'+1/2'`), mixed numbers (`'+1 1/2'`), decimals (`'+1.5'`), and currency (`'+$100'`).

## [v3.1.0] - 2026-02-11

### Added

- [#38] Support for non-ASCII decimal numeral systems (Arabic-Indic, Devanagari, Bengali, Thai, Fullwidth, and 70+ other Unicode `\p{Nd}` digit blocks). For example, `numericQuantity('٣')` now returns `3`.

## [v3.0.0] - 2026-01-21

### Changed

- [#37] Now requires ES2021+ (uses `String.prototype.replaceAll`).
- [#37] In line with the rules of modern JavaScript syntax, repeated separators (e.g. `"1__0"` or `"1,,0"`) are considered invalid. The `allowTrailingInvalid` option will still permit evaluation of characters before any duplicate separators.

### Added

- [#37] Option `decimalSeparator`, accepting values `"."` (default) and `","`. When set to `","`, numbers will be evaluated with European-style decimal comma (e.g. `1,0` is equivalent to `1`, not `10`).

## [v2.1.0] - 2025-06-09

### Added

- `bigIntOnOverflow` option will produce a `bigint` value if the input represents a valid integer greater than `Number.MAX_SAFE_INTEGER` or less than `Number.MIN_SAFE_INTEGER`.

## [v2.0.1] - 2024-01-15

### Fixed

- Corrected links in `package.json` to distributed type definition files.

## [v2.0.0] - 2023-06-16

### Changed

- [#26] `numericQuantity` is now a named export; there is no default export.
- [#26] UMD build assigns all exports, including `numericQuantity`, to the global object `NumericQuantity`. Previously, it assigned the main function to the global namespace as `numericQuantity`.

### Added

- [#26] Support for comma (`','`) and underscore (`'_'`) separators within Arabic numeral sequences. If a numeric sequence has a leading or trailing separator, that sequence will be considered invalid. This will cause `numericQuantity` to return `NaN` unless `allowTrailingInvalid` is `true` (see next item), in which case the sequence in question and everything after it will be ignored.
- [#26] Options object as optional second parameter. Accepts the following options:
  - `allowTrailingInvalid` (`boolean`, default `false`): Allows `numericQuantity` to more closely resemble the behavior of `parseFloat` by accepting and ignoring everything from the first invalid character to the end of the string.
  - `romanNumerals` (`boolean`, default `false`): Enables support for Roman numerals with modern, strict rules, including the Unicode code points `U+2160` through `U+217F`. Roman numerals will only be parsed if an attempt to parse the string based on Arabic numerals fails. To parse Roman numerals unconditionally, call `parseRomanNumerals` directly.
  - `round` (`number | false`, default `3`): Rounds the result to the specified number of decimal places. Use `round: false` to avoid rounding.
- [#26] Support for Unicode "Fraction Numerator One" code point (`'⅟'`, `U+215F`), which must be followed by a numeric sequence (the denominator) to be considered part of a valid fraction representation.
- [#26] Named exports of internal utilities like regular expressions, character maps, types, etc.
- [#26] Build with [tsup](https://tsup.egoist.dev/).

## [v1.0.4] - 2022-04-16

### Fixed

- Corrected filenames in [package.json](./package.json).

## [v1.0.3] - 2022-04-16

### Added

- Build with [Vite](https://vitejs.dev/).

## [v1.0.2] - 2021-08-23

### Added

- [#21] Support for Unicode fraction slash (`⁄`, `U+2044`).

## [v1.0.1] - 2021-02-15

### Fixed

- Added description to [package.json](./package.json).

## [v1.0.0] - 2021-02-11

### Added

- [#12] Build with [tsdx](https://tsdx.io/).

## [v0.5.2] - 2021-02-08

### Fixed

- Updated CI badges on [README.md](./README.md).

## [v0.5.1] - 2019-08-24

### Fixed

- [README.md](./README.md) note about return values.

## [v0.5.0] - 2019-08-24

### Changed

- Returns `NaN` for invalid inputs instead of `-1`.

### Fixed

- [#3] Handles negative numbers.

## [v0.4.2] - 2019-08-23

### Fixed

- Publish `dist` directory only.

## [v0.4.1] - 2019-08-23

### Changed

- Rewritten in TypeScript.

### Added

- Build with [Rollup](https://rollupjs.org/).

## [v0.4.0] - 2019-08-22

### Added

- ESM and CJS builds.

## [v0.3.3] - 2019-07-21

### Added

- JSDoc comments for tooltips

## [v0.3.2] - 2018-09-21

### Added

- TypeScript types.

## [v0.3.1] - 2015-07-16

### Fixed

- Documentation update.

## [v0.3.0] - 2015-07-16

### Added

- UMD support.

### Fixed

- Minor bug fixes.

## [v0.2.0] - 2015-05-14

### Added

- [#1] Accept decimals without a leading zero.

## [v0.1.2] - 2015-03-20

### Fixed

- Minor performance improvement.

## [v0.1.1] - 2015-03-19

### Changed

- Use `parseInt`/`parseFloat` instead of `str - 0` to parse numbers from strings.

## [v0.1.0] - 2015-03-18

### Added

- Initial release.

<!-- Issue/PR links -->

[#1]: https://github.com/jakeboone02/numeric-quantity/issues/1
[#3]: https://github.com/jakeboone02/numeric-quantity/issues/3
[#21]: https://github.com/jakeboone02/numeric-quantity/pull/21
[#12]: https://github.com/jakeboone02/numeric-quantity/pull/12
[#26]: https://github.com/jakeboone02/numeric-quantity/pull/26
[#37]: https://github.com/jakeboone02/numeric-quantity/pull/37
[#38]: https://github.com/jakeboone02/numeric-quantity/pull/38
[#39]: https://github.com/jakeboone02/numeric-quantity/pull/39
[#50]: https://github.com/jakeboone02/numeric-quantity/pull/50
[#52]: https://github.com/jakeboone02/numeric-quantity/pull/52
[#54]: https://github.com/jakeboone02/numeric-quantity/pull/54
[#55]: https://github.com/jakeboone02/numeric-quantity/pull/55
[#56]: https://github.com/jakeboone02/numeric-quantity/pull/56
[#57]: https://github.com/jakeboone02/numeric-quantity/pull/57
[#58]: https://github.com/jakeboone02/numeric-quantity/pull/58
[#64]: https://github.com/jakeboone02/numeric-quantity/pull/64
[#65]: https://github.com/jakeboone02/numeric-quantity/pull/65
[#67]: https://github.com/jakeboone02/numeric-quantity/pull/67

<!-- Release comparison links -->

[unreleased]: https://github.com/jakeboone02/numeric-quantity/compare/v3.3.11...HEAD
[v3.3.11]: https://github.com/jakeboone02/numeric-quantity/compare/v3.3.10...v3.3.11
[v3.3.10]: https://github.com/jakeboone02/numeric-quantity/compare/v3.3.9...v3.3.10
[v3.3.9]: https://github.com/jakeboone02/numeric-quantity/compare/v3.3.8...v3.3.9
[v3.3.8]: https://github.com/jakeboone02/numeric-quantity/compare/v3.3.7...v3.3.8
[v3.3.7]: https://github.com/jakeboone02/numeric-quantity/compare/v3.3.6...v3.3.7
[v3.3.6]: https://github.com/jakeboone02/numeric-quantity/compare/v3.3.5...v3.3.6
[v3.3.5]: https://github.com/jakeboone02/numeric-quantity/compare/v3.3.4...v3.3.5
[v3.3.4]: https://github.com/jakeboone02/numeric-quantity/compare/v3.3.3...v3.3.4
[v3.3.3]: https://github.com/jakeboone02/numeric-quantity/compare/v3.3.2...v3.3.3
[v3.3.2]: https://github.com/jakeboone02/numeric-quantity/compare/v3.3.1...v3.3.2
[v3.3.1]: https://github.com/jakeboone02/numeric-quantity/compare/v3.3.0...v3.3.1
[v3.3.0]: https://github.com/jakeboone02/numeric-quantity/compare/v3.2.2...v3.3.0
[v3.2.2]: https://github.com/jakeboone02/numeric-quantity/compare/v3.2.1...v3.2.2
[v3.2.1]: https://github.com/jakeboone02/numeric-quantity/compare/v3.2.0...v3.2.1
[v3.2.0]: https://github.com/jakeboone02/numeric-quantity/compare/v3.1.0...v3.2.0
[v3.1.0]: https://github.com/jakeboone02/numeric-quantity/compare/v3.0.0...v3.1.0
[v3.0.0]: https://github.com/jakeboone02/numeric-quantity/compare/v2.1.0...v3.0.0
[v2.1.0]: https://github.com/jakeboone02/numeric-quantity/compare/v2.0.1...v2.1.0
[v2.0.1]: https://github.com/jakeboone02/numeric-quantity/compare/v2.0.0...v2.0.1
[v2.0.0]: https://github.com/jakeboone02/numeric-quantity/compare/v1.0.4...v2.0.0
[v1.0.4]: https://github.com/jakeboone02/numeric-quantity/compare/v1.0.3...v1.0.4
[v1.0.3]: https://github.com/jakeboone02/numeric-quantity/compare/v1.0.2...v1.0.3
[v1.0.2]: https://github.com/jakeboone02/numeric-quantity/compare/v1.0.1...v1.0.2
[v1.0.1]: https://github.com/jakeboone02/numeric-quantity/compare/v1.0.0...v1.0.1
[v1.0.0]: https://github.com/jakeboone02/numeric-quantity/compare/v0.5.2...v1.0.0
[v0.5.2]: https://github.com/jakeboone02/numeric-quantity/compare/v0.5.1...v0.5.2
[v0.5.1]: https://github.com/jakeboone02/numeric-quantity/compare/v0.5.0...v0.5.1
[v0.5.0]: https://github.com/jakeboone02/numeric-quantity/compare/v0.4.2...v0.5.0
[v0.4.2]: https://github.com/jakeboone02/numeric-quantity/compare/v0.4.1...v0.4.2
[v0.4.1]: https://github.com/jakeboone02/numeric-quantity/compare/v0.4.0...v0.4.1
[v0.4.0]: https://github.com/jakeboone02/numeric-quantity/compare/v0.3.3...v0.4.0
[v0.3.3]: https://github.com/jakeboone02/numeric-quantity/compare/v0.3.2...v0.3.3
[v0.3.2]: https://github.com/jakeboone02/numeric-quantity/compare/v0.3.1...v0.3.2
[v0.3.1]: https://github.com/jakeboone02/numeric-quantity/compare/v0.3.0...v0.3.1
[v0.3.0]: https://github.com/jakeboone02/numeric-quantity/compare/v0.2.0...v0.3.0
[v0.2.0]: https://github.com/jakeboone02/numeric-quantity/compare/v0.1.2...v0.2.0
[v0.1.2]: https://github.com/jakeboone02/numeric-quantity/compare/v0.1.1...v0.1.2
[v0.1.1]: https://github.com/jakeboone02/numeric-quantity/compare/v0.1.0...v0.1.1
[v0.1.0]: https://github.com/jakeboone02/numeric-quantity/tree/v0.1.0
