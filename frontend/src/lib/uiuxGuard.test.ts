import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC_ROOT = path.resolve(__dirname, '..');
const SOURCE_EXT = /\.(ts|tsx)$/;
const TEST_FILE = /\.test\.(ts|tsx)$/;
const USE_CLIENT_DIRECTIVE =
  /^\s*(?:\/\*[\s\S]*?\*\/\s*|\/\/[^\n]*\n\s*)*['"]use client['"]/;
const OFF_PALETTE_SHADE =
  /\b(?:purple|violet|fuchsia|indigo)-(?:50|100|200|300|400|500|600|700|800|900|950)\b/;

interface SourceFile {
  relPath: string;
  content: string;
  lines: string[];
}

function collectSourceFiles(dir: string): SourceFile[] {
  const results: SourceFile[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(fullPath));
    } else if (
      entry.isFile() &&
      SOURCE_EXT.test(entry.name) &&
      !TEST_FILE.test(entry.name)
    ) {
      const content = fs.readFileSync(fullPath, 'utf8');
      results.push({
        relPath: path.relative(SRC_ROOT, fullPath).replaceAll('\\', '/'),
        content,
        lines: content.split(/\r?\n/),
      });
    }
  }
  return results;
}

function findLineMatches(
  files: SourceFile[],
  pattern: RegExp,
  predicate?: (file: SourceFile) => boolean,
): string[] {
  const hits: string[] = [];
  for (const file of files) {
    if (predicate && !predicate(file)) continue;
    file.lines.forEach((line, index) => {
      if (pattern.test(line)) {
        hits.push(`${file.relPath}:${index + 1}: ${line.trim()}`);
      }
    });
  }
  return hits;
}

const sourceFiles = collectSourceFiles(SRC_ROOT);

describe('UI/UX static regression guard', () => {
  it('scans a non-empty set of non-test TypeScript source files', () => {
    expect(sourceFiles.length).toBeGreaterThan(0);
  });

  it('has zero bg-clip-text usages across src/**/*.{ts,tsx}', () => {
    const hits = findLineMatches(sourceFiles, /\bbg-clip-text\b/);
    expect(hits).toEqual([]);
  });

  it('has zero transition-all usages across src/**/*.{ts,tsx}', () => {
    const hits = findLineMatches(sourceFiles, /\btransition-all\b/);
    expect(hits).toEqual([]);
  });

  it('has zero INTERNAL_API_URL references in client components', () => {
    const hits = findLineMatches(
      sourceFiles,
      /\bINTERNAL_API_URL\b/,
      (file) => USE_CLIENT_DIRECTIVE.test(file.content),
    );
    expect(hits).toEqual([]);
  });

  it('has zero off-palette purple/violet/fuchsia/indigo Tailwind shades', () => {
    const hits = findLineMatches(sourceFiles, OFF_PALETTE_SHADE);
    expect(hits).toEqual([]);
  });
});
