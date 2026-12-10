/**
 * User-visible strings never carry internal requirement / decision ids ("(D7.6)",
 * "(A2d)") or the name of the product whose behaviour a tool reproduces ("SegWorks").
 * Those belong in comments. Comments are skipped: the scan reads the string literals,
 * template text and JSX text of every renderer source file through the TypeScript
 * parser, so only text that can reach the screen (titles, labels, tooltips) is checked.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const RENDERER = path.resolve(__dirname, '../../..');
const INTERNAL = /\([A-Z]\d+(\.\d+)?[a-z]?\)|SegWorks/;

function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__' || entry.name === 'e2e') continue;
      out.push(...sourceFiles(p));
    } else if (/\.tsx?$/.test(entry.name) && !/\.(test|spec)\.tsx?$/.test(entry.name) && !entry.name.endsWith('.d.ts')) {
      out.push(p);
    }
  }
  return out;
}

/** Every piece of literal text in a file: strings, template text, JSX text. */
function literalTexts(file: string): Array<{ line: number; text: string }> {
  const src = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true,
    file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const out: Array<{ line: number; text: string }> = [];
  const visit = (node: ts.Node): void => {
    if (
      ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isJsxText(node) ||
      ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)
    ) {
      out.push({ line: src.getLineAndCharacterOfPosition(node.getStart()).line + 1, text: node.text });
    }
    ts.forEachChild(node, visit);
  };
  visit(src);
  return out;
}

describe('user-visible strings', () => {
  it('carry no internal requirement ids or SegWorks references', () => {
    const hits: string[] = [];
    for (const file of sourceFiles(RENDERER)) {
      for (const { line, text } of literalTexts(file)) {
        if (INTERNAL.test(text)) hits.push(`${path.relative(RENDERER, file)}:${line}: ${text.trim()}`);
      }
    }
    expect(hits).toEqual([]);
  });
});
