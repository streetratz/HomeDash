// @vitest-environment node
import { describe, expect, it } from 'vitest';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Linter } from 'eslint';
import tseslint from 'typescript-eslint';

/**
 * The raw-colour guard rail (#85) is an esquery regex inside eslint.config.mjs.
 * An invalid esquery regex silently matches nothing, so prove the shipped rule
 * still flags raw colours and leaves theme tokens alone.
 */

type ConfigBlock = { files?: string[]; rules?: Linter.RulesRecord };

async function loadGuardRule(): Promise<Linter.RulesRecord> {
  const configUrl = pathToFileURL(path.resolve(__dirname, '../../../eslint.config.mjs')).href;
  const mod = (await import(/* @vite-ignore */ configUrl)) as { default: ConfigBlock[] };
  const rule = mod.default.find((b) => b.rules?.['no-restricted-syntax'])?.rules?.[
    'no-restricted-syntax'
  ];
  if (!rule) throw new Error('theme colour guard rule not found');
  return { 'no-restricted-syntax': rule };
}

async function lint(code: string): Promise<number> {
  const rules = await loadGuardRule();
  const linter = new Linter({ configType: 'flat' });
  const messages = linter.verify(
    code,
    [
      {
        files: ['**/*.tsx'],
        languageOptions: {
          parser: tseslint.parser,
          parserOptions: { ecmaFeatures: { jsx: true } },
        },
        rules,
      },
    ],
    'probe.tsx',
  );
  const fatal = messages.find((m) => m.fatal);
  if (fatal) throw new Error(fatal.message);
  return messages.filter((m) => m.ruleId === 'no-restricted-syntax').length;
}

describe('theme colour lint rule', () => {
  it.each([
    ["const c = 'p-2 text-red-500';"],
    ["const c = 'hover:bg-white/10';"],
    ['const c = `x ${String(1)} dark:border-black y`;'],
    ["const c = 'border-[#ffffff]';"],
    ["const c = 'ring-offset-slate-900';"],
    ["const c = 'hover:text-status-danger';"],
    ['const el = <div className="from-black/60" />;'],
  ])('flags raw colour classes: %s', async (code) => {
    expect(await lint(code)).toBe(1);
  });

  it.each([
    ["const c = 'text-foreground bg-success/15 text-danger-fg';"],
    ["const c = 'to-transparent from-media/60 text-media-fg bg-scrim';"],
    ["const c = 'text-redesign whitelist bg-whitesmoke';"],
  ])('allows theme tokens and look-alike words: %s', async (code) => {
    expect(await lint(code)).toBe(0);
  });
});
