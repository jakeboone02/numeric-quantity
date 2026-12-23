import { describe, expect, Matchers, test } from 'bun:test';
import { normalizeDigits, numericRegex, numericRegexWithTrailingInvalid } from './constants';
import { isNumericQuantity } from './isNumericQuantity';
import { numericQuantity } from './numericQuantity';
import { numericQuantityTests } from './numericQuantityTests';

// Verify that decimalDigitBlockStarts covers every \p{Nd} codepoint.
// If a future Unicode version adds a new Nd block, this test will fail.
const ndRegex = /^\p{Nd}$/u;
describe('Unicode \\p{Nd} drift check', () => {
  test('normalizeDigits handles every \\p{Nd} codepoint', () => {
    for (let cp = 0x0660; cp <= 0x10ffff; cp++) {
      if (cp >= 0xd800 && cp <= 0xdfff) continue;
      const ch = String.fromCodePoint(cp);
      if (ndRegex.test(ch)) {
        expect(normalizeDigits(ch)).toMatch(/^[0-9]$/);
      }
    }
  });
});

for (const [title, tests] of Object.entries(numericQuantityTests)) {
  describe(title, () => {
    for (const [arg, expected, options] of tests) {
      test(`${
        ['string', 'object'].includes(typeof arg)
          ? JSON.stringify(arg)
          : `${arg}`.replace(/(?:\r?\n)/g, ' ')
      }${
        typeof options !== 'undefined' ? ` with option ${JSON.stringify(options)}` : ''
      } should evaluate to ${expected}`, () => {
        const expectation = expect(numericQuantity(arg, options));
        if (typeof expected === 'bigint') {
          (expectation as unknown as Matchers<bigint>).toBe(expected);
        } else if (isNaN(expected)) {
          expectation.toBeNaN();
        } else {
          expectation.toBe(expected);
        }
      });
    }
  });
}

describe('numeric regex sync', () => {
  // The two patterns must differ only in the tail. Catches drift if one is edited alone.
  test('numericRegexWithTrailingInvalid matches numericRegex except for the tail', () => {
    const trailingTail = String.raw`(\s*[^.\d/].*)?`;
    expect(numericRegexWithTrailingInvalid.source.endsWith(trailingTail)).toBe(true);
    expect(`${numericRegexWithTrailingInvalid.source.slice(0, -trailingTail.length)}$`).toBe(
      numericRegex.source
    );
    expect(numericRegexWithTrailingInvalid.flags).toBe(numericRegex.flags);
  });
});

describe('isNumericQuantity', () => {
  test('returns true for valid numbers', () => {
    expect(isNumericQuantity('123')).toBe(true);
    expect(isNumericQuantity('1.5')).toBe(true);
    expect(isNumericQuantity('1/2')).toBe(true);
    expect(isNumericQuantity('1 1/2')).toBe(true);
    expect(isNumericQuantity('½')).toBe(true);
    expect(isNumericQuantity(42)).toBe(true);
    expect(isNumericQuantity('+42')).toBe(true);
  });

  test('returns false for invalid numbers', () => {
    expect(isNumericQuantity('NaN')).toBe(false);
    expect(isNumericQuantity('')).toBe(false);
    expect(isNumericQuantity('abc')).toBe(false);
    expect(isNumericQuantity('$100')).toBe(false);
  });

  test('respects options', () => {
    expect(isNumericQuantity('XII')).toBe(false);
    expect(isNumericQuantity('XII', { romanNumerals: true })).toBe(true);
    expect(isNumericQuantity('$100', { allowCurrency: true })).toBe(true);
    expect(isNumericQuantity('50%', { percentage: true })).toBe(true);
  });

  test('returns true for bigint values', () => {
    expect(isNumericQuantity('9007199254740992', { bigIntOnOverflow: true })).toBe(true);
  });

  test('returns false for symbol input', () => {
    expect(isNumericQuantity(Symbol())).toBe(false);
    expect(isNumericQuantity(Symbol('1'))).toBe(false);
  });
});

describe('symbol input', () => {
  test('returns NaN instead of throwing', () => {
    expect(numericQuantity(Symbol())).toBeNaN();
    expect(numericQuantity(Symbol('1'))).toBeNaN();
  });

  test('verbose input is the stringified symbol', () => {
    const result = numericQuantity(Symbol('1'), { verbose: true });
    expect(result.value).toBeNaN();
    expect(result.input).toBe('Symbol(1)');
  });
});

describe('uncoercible input', () => {
  test('returns NaN instead of throwing', () => {
    expect(numericQuantity(Object.create(null))).toBeNaN();
    expect(
      numericQuantity({
        toString() {
          throw new Error('nope');
        },
      })
    ).toBeNaN();
    expect(isNumericQuantity(Object.create(null))).toBe(false);
  });

  test('verbose input is an empty string', () => {
    const result = numericQuantity(Object.create(null), { verbose: true });
    expect(result.value).toBeNaN();
    expect(result.input).toBe('');
  });
});

describe('absurd exponents', () => {
  const hugeExponent = '9'.repeat(400);

  test('falls back to the number path instead of throwing', () => {
    expect(numericQuantity(`1e${hugeExponent}`, { bigIntOnOverflow: true })).toBe(Infinity);
    expect(numericQuantity(`1e-${hugeExponent}`, { bigIntOnOverflow: true })).toBe(0);
  });

  test('still evaluates bounded exponents exactly', () => {
    expect(numericQuantity('9007199254740993e1', { bigIntOnOverflow: true })).toBe(
      90071992547409930n
    );
  });
});

describe('superscript fraction after a whole number', () => {
  test('keeps the whole number separate in verbose output', () => {
    const result = numericQuantity('2¹⁄₂', { verbose: true });
    expect(result.value).toBe(2.5);
    expect(result.whole).toBe(2);
    expect(result.numerator).toBe(1);
    expect(result.denominator).toBe(2);
  });
});

describe('trailing invalid metadata', () => {
  test('is captured for multi-comma input when trailing invalid is disallowed', () => {
    const result = numericQuantity('1,2,3', {
      decimalSeparator: ',',
      allowTrailingInvalid: false,
      verbose: true,
    });
    expect(result.value).toBeNaN();
    expect(result.trailingInvalid).toBe(',3');
  });

  test('includes second comma and trailing characters', () => {
    const result = numericQuantity('1,2,345', {
      decimalSeparator: ',',
      allowTrailingInvalid: false,
      verbose: true,
    });
    expect(result.value).toBeNaN();
    expect(result.trailingInvalid).toBe(',345');
  });

  test('includes second comma when there is nothing after it', () => {
    const result = numericQuantity('1,2,', {
      decimalSeparator: ',',
      allowTrailingInvalid: false,
      verbose: true,
    });
    expect(result.value).toBeNaN();
    expect(result.trailingInvalid).toBe(',');
  });
});

describe('verbose output', () => {
  test('returns object with value and input', () => {
    const result = numericQuantity('123', { verbose: true });
    expect(result).toEqual({ value: 123, input: '123' });
  });

  test('includes currencyPrefix when currency stripped from start', () => {
    const result = numericQuantity('$100', {
      verbose: true,
      allowCurrency: true,
    });
    expect(result.value).toBe(100);
    expect(result.currencyPrefix).toBe('$');
  });

  test('includes currencySuffix when currency stripped from end', () => {
    const result = numericQuantity('100€', {
      verbose: true,
      allowCurrency: true,
    });
    expect(result.value).toBe(100);
    expect(result.currencySuffix).toBe('€');
  });

  test('includes percentageSuffix when % stripped', () => {
    const result = numericQuantity('50%', {
      verbose: true,
      percentage: 'decimal',
    });
    expect(result.value).toBe(0.5);
    expect(result.percentageSuffix).toBe(true);
  });

  test('includes trailingInvalid when trailing chars ignored', () => {
    const result = numericQuantity('100abc', {
      verbose: true,
      allowTrailingInvalid: true,
    });
    expect(result.value).toBe(100);
    expect(result.trailingInvalid).toBe('abc');
  });

  test('strips % leading trailing invalid chars', () => {
    const result = numericQuantity('50%% abc', {
      verbose: true,
      percentage: 'decimal',
      allowTrailingInvalid: true,
    });
    expect(result).toEqual({
      value: 0.5,
      input: '50%% abc',
      percentageSuffix: true,
      trailingInvalid: '% abc',
    });
  });

  test('rounded mixed number keeps raw parts in metadata', () => {
    const result = numericQuantity('-3 4/7%', {
      verbose: true,
      percentage: 'decimal',
    });
    expect(result).toEqual({
      value: -0.03571,
      input: '-3 4/7%',
      sign: '-',
      whole: 3,
      numerator: 4,
      denominator: 7,
      percentageSuffix: true,
    });
  });

  test.each([
    ['9007199254740993 1/2', 9007199254740994n, { whole: 9007199254740992, numerator: 1 }],
    ['-9007199254740993 1/2', -9007199254740994n, { whole: 9007199254740992, numerator: 1 }],
    ['18014398509481986/2', 9007199254740993n, { numerator: 18014398509481984 }],
    ['1800 1/2', 1800.5, { whole: 1800, numerator: 1 }],
  ])('keeps fraction parts with bigIntOnOverflow (%s)', (input, value, parts) => {
    const result = numericQuantity(input, { verbose: true, bigIntOnOverflow: true });
    expect(result).toEqual({
      value,
      input,
      ...(input.startsWith('-') ? { sign: '-' } : {}),
      ...parts,
      denominator: 2,
    });
  });

  test('includes trailingInvalid even when allowTrailingInvalid is false', () => {
    const result = numericQuantity('100abc', {
      verbose: true,
    });
    expect(result.value).toBeNaN();
    expect(result.input).toBe('100abc');
    expect(result.trailingInvalid).toBe('abc');
  });

  test('trailingInvalid with comma decimal separator', () => {
    const result = numericQuantity('1,000,001', {
      verbose: true,
      decimalSeparator: ',',
      allowTrailingInvalid: true,
    });
    expect(result.value).toBe(1);
    expect(result.trailingInvalid).toBe(',001');

    const result2 = numericQuantity('10,00.00,0', {
      verbose: true,
      decimalSeparator: ',',
      allowTrailingInvalid: true,
    });
    expect(result2.value).toBe(10);
    expect(result2.trailingInvalid).toBe(',0');
  });

  test('trailingInvalid preserves the full unconsumed suffix from the original input', () => {
    // "." is internally replaced with "_" in comma-decimal mode; the placeholder must not
    // leak, and the chars after the second comma must not be dropped
    const result = numericQuantity('10,00.,0', {
      verbose: true,
      decimalSeparator: ',',
      allowTrailingInvalid: true,
    });
    expect(result.value).toBe(10);
    expect(result.trailingInvalid).toBe('.,0');

    const result2 = numericQuantity('10,00.,0', {
      verbose: true,
      decimalSeparator: ',',
      allowTrailingInvalid: false,
    });
    expect(result2.value).toBeNaN();
    expect(result2.trailingInvalid).toBe('.,0');
  });

  test('handles combined currency and percentage', () => {
    const result = numericQuantity('$50%', {
      verbose: true,
      allowCurrency: true,
      percentage: 'decimal',
    });
    expect(result.value).toBe(0.5);
    expect(result.currencyPrefix).toBe('$');
    expect(result.percentageSuffix).toBe(true);
  });

  test.each([
    ['suffix first', '100€%'],
    ['percent first', '100%€'],
  ])('populates affix fields regardless of affix order (%s)', (_name, input) => {
    const result = numericQuantity(input, {
      verbose: true,
      allowCurrency: true,
      percentage: 'decimal',
    });
    expect(result.value).toBe(1);
    expect(result.currencySuffix).toBe('€');
    expect(result.percentageSuffix).toBe(true);
  });

  test('returns NaN value for invalid input', () => {
    const result = numericQuantity('invalid', {
      verbose: true,
    });
    expect(result.value).toBeNaN();
    expect(result.input).toBe('invalid');
  });

  test('works with number input', () => {
    const result = numericQuantity(42, { verbose: true });
    expect(result).toEqual({ value: 42, input: '42' });
  });

  test('works with bigIntOnOverflow', () => {
    const result = numericQuantity('9007199254740992', {
      verbose: true,
      bigIntOnOverflow: true,
    });
    expect(result.value).toBe(9007199254740992n);
    expect(result.input).toBe('9007199254740992');
  });

  test('includes fraction components for mixed fraction', () => {
    const result = numericQuantity('1 2/3', { verbose: true });
    expect(result.value).toBe(1.667);
    expect(result.whole).toBe(1);
    expect(result.numerator).toBe(2);
    expect(result.denominator).toBe(3);
  });

  test('includes fraction components for pure fraction', () => {
    const result = numericQuantity('2/3', { verbose: true });
    expect(result.value).toBe(0.667);
    expect(result.whole).toBeUndefined();
    expect(result.numerator).toBe(2);
    expect(result.denominator).toBe(3);
  });

  test('includes fraction components for vulgar fraction', () => {
    const result = numericQuantity('½', { verbose: true });
    expect(result.value).toBe(0.5);
    expect(result.whole).toBeUndefined();
    expect(result.numerator).toBe(1);
    expect(result.denominator).toBe(2);
  });

  test('includes fraction components for mixed vulgar fraction', () => {
    const result = numericQuantity('2½', { verbose: true });
    expect(result.value).toBe(2.5);
    expect(result.whole).toBe(2);
    expect(result.numerator).toBe(1);
    expect(result.denominator).toBe(2);
  });

  test('omits fraction components for integer', () => {
    const result = numericQuantity('42', { verbose: true });
    expect(result.value).toBe(42);
    expect(result.whole).toBeUndefined();
    expect(result.numerator).toBeUndefined();
    expect(result.denominator).toBeUndefined();
  });

  test('omits fraction components for decimal', () => {
    const result = numericQuantity('1.5', { verbose: true });
    expect(result.value).toBe(1.5);
    expect(result.whole).toBeUndefined();
    expect(result.numerator).toBeUndefined();
    expect(result.denominator).toBeUndefined();
  });

  test('fraction components are unsigned for negative mixed fraction', () => {
    const result = numericQuantity('-1 2/3', { verbose: true });
    expect(result.value).toBe(-1.667);
    expect(result.whole).toBe(1);
    expect(result.numerator).toBe(2);
    expect(result.denominator).toBe(3);
  });

  test('includes sign for negative input', () => {
    const result = numericQuantity('-42', { verbose: true });
    expect(result.value).toBe(-42);
    expect(result.sign).toBe('-');
  });

  test('includes sign for positive input with +', () => {
    const result = numericQuantity('+42', { verbose: true });
    expect(result.value).toBe(42);
    expect(result.sign).toBe('+');
  });

  test('omits sign when no explicit sign', () => {
    const result = numericQuantity('42', { verbose: true });
    expect(result.value).toBe(42);
    expect(result.sign).toBeUndefined();
  });
});

/**
 * Group 2 of both numeric patterns is `((?:\d(?:[,_]\d|\d)*)?)`. It was once `*` rather
 * than `?`, which made a failing match exponential in the length of a digit run.
 */
describe('numeric regex backtracking', () => {
  /** The previous, ambiguous form of group 2. */
  const ambiguousSource = (source: string) =>
    source.replace(String.raw`((?:\d(?:[,_]\d|\d)*)?)`, String.raw`((?:\d(?:[,_]\d|\d)*)*)`);

  test('group 2 is not an ambiguous nested quantifier', () => {
    for (const re of [numericRegex, numericRegexWithTrailingInvalid]) {
      expect(re.source).toInclude(String.raw`((?:\d(?:[,_]\d|\d)*)?)`);
      expect(re.source).not.toInclude(String.raw`((?:\d(?:[,_]\d|\d)*)*)`);
    }
  });

  // `?` and `*` accept the same language here, so this must be a pure performance change.
  test('matches exactly what the ambiguous form matched', () => {
    const inputs = [
      '1',
      '1.5',
      '1,000',
      '1_000',
      '1,000,000.5',
      '1 2/3',
      '2/3',
      '2 / 3',
      '-2 1/3',
      '+2',
      '1e3',
      '1.5e-3',
      '.5',
      '.5e3',
      '0',
      '00',
      '1,',
      ',1',
      '1,,000',
      '1__0',
      '1 2 3',
      '12345678901234567890',
      '1,2,3,4,5',
      ' 1 ',
      '1abc',
      '1 2/3 xyz',
      '',
      'abc',
      '1/0',
    ];
    for (const re of [numericRegex, numericRegexWithTrailingInvalid]) {
      const ambiguous = new RegExp(ambiguousSource(re.source), re.flags);
      for (const input of inputs) {
        expect([input, re.exec(input)]).toEqual([input, ambiguous.exec(input)]);
      }
    }
  });

  // The ambiguous form took ~15s for 30 digits on V8; JSC merely caps the backtracking.
  test('fails fast on a long digit run', () => {
    const input = `${'1'.repeat(64)}!`;
    const start = performance.now();
    expect(numericRegex.exec(input)).toBeNull();
    expect(performance.now() - start).toBeLessThan(500);
  });

  // Adjacent `\s*`s split a whitespace run every way before failing: quadratic, and worse once
  // inlined unanchored by consumers. `(?!\s)` makes each run atomic without changing matches.
  test('fails fast on long whitespace runs', () => {
    for (const re of [numericRegex, numericRegexWithTrailingInvalid]) {
      for (const input of [`-${' '.repeat(20_000)}1+`, `1 2${' '.repeat(20_000)}x`]) {
        const start = performance.now();
        re.exec(input);
        expect(performance.now() - start).toBeLessThan(100);
      }
    }
  });

  test('long whitespace runs still match', () => {
    expect(numericRegexWithTrailingInvalid.exec(`-${' '.repeat(20_000)}1+`)?.[7]).toBe('+');
  });

  test('whitespace runs match exactly what they matched before', () => {
    const loose = (source: string) =>
      source
        .replace(String.raw`\s*(?!\s)((`, String.raw`\s*((`)
        .replace(String.raw`\s*(?!\s))?`, String.raw`\s*)?`);
    const inputs = ['- 1', '+  1 2/3', '1    1  /100', '2 2  /0', '1 2 / 3', '-  .5', '1  /  2 x'];
    for (const re of [numericRegex, numericRegexWithTrailingInvalid]) {
      const before = new RegExp(loose(re.source), re.flags);
      expect(before.source).not.toBe(re.source);
      for (const input of inputs) {
        expect([input, re.exec(input)]).toEqual([input, before.exec(input)]);
      }
    }
  });
});
