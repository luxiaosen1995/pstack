import fs from 'node:fs'
import { describe, expect, it } from 'vitest'
import { collectEmbeddedPromptInventory } from '../scripts/agent-text/inventory.ts'
import type { TextInventory } from '../scripts/agent-text/inventory.ts'
import { lintText } from '../scripts/lint-code-contracts.ts'
const hasSourceInventory = fs.existsSync('audit/agent-text/source-inventory.json')

describe('可执行契约 lint', () => {
  it('安全写法通过：unknown 收窄、instanceof、as const、诊断用 warn', () => {
    const source = [
      'export function read(value: unknown): string {',
      '  if (typeof value === "string") return value',
      '  if (value instanceof Error) return value.message',
      '  return "ok"',
      '}',
      'const modes = ["a", "b"] as const',
      'export function warn(): void { console.warn(modes.length) }',
    ].join('\n')
    expect(lintText('safe.ts', source)).toEqual([])
  })

  it('显式 any、类型断言、抑制注释、交付日志都会报出具体规则和位置', () => {
    const source = [
      '// @ts-ignore',
      'export function bad(input: unknown): number {',
      '  const value = input as number',
      '  const list: any[] = []',
      '  console.log(value, list)',
      '  return value',
      '}',
    ].join('\n')
    const rules = lintText('bad.ts', source).map(item => item.rule)
    expect(rules).toEqual(['no-type-suppression', 'no-type-assertions', 'no-explicit-any', 'no-console-log'])
  })

  it('lint 扫描仓库时报告真实违规，空源码与合法代码不误报', () => {
    expect(lintText('empty.ts', 'export const value: unknown = null\n')).toEqual([])
    expect(lintText('bad.ts', 'export const value = JSON.parse("x") as string\n')).toMatchObject([{ rule: 'no-type-assertions', line: 1 }])
  })
})

describe('智能体文本盘点与分类', () => {
  it.skipIf(!hasSourceInventory)('169 份 Markdown 全部入账，字节数与源文件一致；生成 YAML 只算结构元数据', () => {
    const inventory: TextInventory = JSON.parse(fs.readFileSync('audit/agent-text/source-inventory.json', 'utf8'))
    const expectedMarkdown = inventory.files.filter(file => file.kind === 'markdown')
    expect(expectedMarkdown).toHaveLength(169)
    expect(expectedMarkdown.reduce((sum, file) => sum + file.bytes, 0)).toBe(618299)
    expect(inventory.totals.configFiles).toBe(60)
    expect(inventory.files.filter(file => file.generated).every(file => file.statements.length === 0 && file.structuralOnly === true)).toBe(true)
  })

  it.skipIf(!hasSourceInventory)('每个非结构片段被抽取且语句 ID 唯一；不存在未分类正文', () => {
    const inventory: TextInventory = JSON.parse(fs.readFileSync('audit/agent-text/source-inventory.json', 'utf8'))
    const statements = inventory.files.flatMap(file => file.statements)
    expect(statements.length).toBe(inventory.totals.statements)
    expect(new Set(statements.map(statement => statement.id)).size).toBe(statements.length)
    expect(statements.every(statement => statement.text.trim().length > 0 && statement.category !== undefined && statement.evidence !== undefined)).toBe(true)
    expect(statements.some(statement => statement.category === 'D')).toBe(true)
    expect(statements.some(statement => statement.category === 'M')).toBe(true)
    expect(statements.some(statement => statement.category === 'J')).toBe(true)
  })

  it.skipIf(!hasSourceInventory)('重复的 Comment Sicko 提示只由根 agents 原文拥有；内嵌适配提示也进入盘点', () => {
    const source = JSON.parse(fs.readFileSync('audit/agent-text/source-inventory.json', 'utf8'))
    expect(source.files.find((file: { path: string }) => file.path === 'skills/no-comments/references/comment-sicko.md')?.canonicalOf).toBe('agents/comment-sicko.md')
    expect(source.files.find((file: { path: string }) => file.path === 'agents/comment-sicko.md')?.canonicalOf).toBeUndefined()
    const embedded = collectEmbeddedPromptInventory(process.cwd())
    expect(embedded.map(file => file.path)).toEqual(['src/host/adapter.ts#CORE', 'src/host/adapter.ts#adaptAgentText.note'])
    expect(embedded.flatMap(file => file.statements).length).toBeGreaterThan(10)
  })
})
