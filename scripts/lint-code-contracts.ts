import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

export type ContractRule = 'no-explicit-any' | 'no-type-assertions' | 'no-type-suppression' | 'no-console-log'
export interface ContractViolation { readonly file: string; readonly line: number; readonly column: number; readonly rule: ContractRule; readonly message: string }

const CONSOLE_FORBIDDEN = new Set(['log', 'debug', 'info', 'trace', 'dir', 'table'])
const SUPPRESSION = /@ts-(?:ignore|expect-error|nocheck)|eslint-disable/u

function lineOf(source: ts.SourceFile, pos: number): { line: number; column: number } {
  const location = source.getLineAndCharacterOfPosition(pos)
  return { line: location.line + 1, column: location.character + 1 }
}

export function lintText(file: string, text: string): ContractViolation[] {
  const kind = file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, kind)
  const violations: ContractViolation[] = []
  const add = (node: ts.Node, rule: ContractRule, message: string) => {
    const at = lineOf(source, node.getStart(source))
    violations.push({ file, ...at, rule, message })
  }
  const visitedComments = new Set<number>()
  const inspectComments = (node: ts.Node) => {
    for (const range of ts.getLeadingCommentRanges(text, node.getFullStart()) ?? []) {
      if (visitedComments.has(range.pos)) continue
      visitedComments.add(range.pos)
      if (SUPPRESSION.test(text.slice(range.pos, range.end))) {
        const at = lineOf(source, range.pos)
        violations.push({ file, ...at, rule: 'no-type-suppression', message: '不允许用注释压制类型或 lint 检查；在边界解析或修正类型' })
      }
    }
  }
  const visit = (node: ts.Node): void => {
    inspectComments(node)
    if (node.kind === ts.SyntaxKind.AnyKeyword) add(node, 'no-explicit-any', '不得显式使用 any；未知输入先声明为 unknown 并解析')
    if (ts.isAsExpression(node) && node.type.getText(source) !== 'const') {
      add(node, 'no-type-assertions', '不得用 as 断言类型；用 instanceof、类型守卫或未知输入解析器收窄')
    }
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && ts.isIdentifier(node.expression.expression) && node.expression.expression.text === 'console') {
      const method = node.expression.name.text
      if (CONSOLE_FORBIDDEN.has(method)) add(node, 'no-console-log', '交付代码不得调用 console.' + method + '；通过返回值、异常或结构化诊断报告')
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return violations
}

function sourceFiles(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) sourceFiles(full, out)
    else if (entry.isFile() && /\.(?:ts|tsx)$/u.test(entry.name)) out.push(full)
  }
  return out
}

export function lintRepository(root: string): ContractViolation[] {
  const files: string[] = []
  for (const dir of ['src', 'scripts', 'tests']) sourceFiles(path.join(root, dir), files)
  return files.flatMap(file => lintText(path.relative(root, file).split(path.sep).join('/'), fs.readFileSync(file, 'utf8')))
}

function main(): void {
  const violations = lintRepository(process.cwd())
  for (const violation of violations) process.stdout.write(`${violation.file}:${violation.line}:${violation.column} ${violation.rule} ${violation.message}\n`)
  process.stdout.write((violations.length === 0 ? '✓ ' : '✗ ') + `代码契约：${violations.length} 个违规\n`)
  process.exitCode = violations.length === 0 ? 0 : 1
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
