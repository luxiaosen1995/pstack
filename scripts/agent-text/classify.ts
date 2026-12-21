import type { TextFileRecord, TextInventory, TextStatement } from './inventory.ts'

export const MECHANISMS = {
  'lint:no-explicit-any': 'scripts/lint-code-contracts.ts 禁止源码、脚本、测试中的显式 any；typescript strict 开启。',
  'lint:no-type-assertions': 'scripts/lint-code-contracts.ts 禁止 as 类型断言，只允许不改变值的 as const；边界改用类型守卫与 schema 解析。',
  'lint:no-type-suppression': 'scripts/lint-code-contracts.ts 禁止 @ts-ignore/@ts-expect-error/@ts-nocheck 与 eslint-disable 抑制。',
  'lint:no-console-log': 'scripts/lint-code-contracts.ts 禁止交付的 src 中调用 console.log/debug/info；warn/error 用于诊断。',
  'generator:runtime-freshness': 'scripts/check-generated.ts 与 tests/runtime.test.ts 验证摘要、文件集合与逐字节一致性。',
  'test:implementation-contracts': 'tests/*.test.{ts,tsx} 实际测试插入、定位、搜索、焦点、提供方读取和运行时副本。',
  'diagnostic:exact-skill-id': 'src/host/provider.ts 的读取失败、frontmatter/正文无效告警同时输出清单稳定 id 与公开技能名；tests/provider.test.ts 锁定该格式。',
  'test:legacy-manifest-optional-defaults': 'tests/runtime-schema.test.ts 明确锁定缺少全部可选字段的旧清单仍可解析、空技能清单合法、必填字段仍被拒绝。',
  'generator:no-adapter-prompt': '生成器只投影结构化 frontmatter 与原文，不向运行时注入适配规则；tests/runtime.test.ts 锁定无额外约定文本。',
} as const

export type MechanismId = keyof typeof MECHANISMS

const M_BY_ID: Readonly<Record<string, MechanismId>> = {
  'AT-007062': 'lint:no-explicit-any',
  'AT-007064': 'lint:no-type-assertions',
  'AT-007065': 'lint:no-type-assertions',
  'AT-007084': 'lint:no-console-log',
  'AT-004128': 'lint:no-type-suppression',
}

const D_EVIDENCE: Readonly<Record<string, string>> = {
  'skills/no-comments/references/comment-sicko.md': '与 agents/comment-sicko.md 字节相同；agents 中的原文是唯一源，运行时 generate 才把副本放进技能的 references/。',
  'docs/dsh/test-plan.md': '方案中的行为断言均已由 tests/*.test.{ts,tsx}、src/host/provider.ts、src/client/PstackSkillsButton.tsx 与 scripts/check-generated.ts 实现和检查；源码/测试是唯一事实来源。',
}

export function classifyStatement(file: TextFileRecord, statement: TextStatement): { category: 'D' | 'M' | 'J'; evidence: string; mechanism?: MechanismId } {
  if (file.kind === 'prompt-constant') {
    // These strings are emitted around every skill body by the runtime adapter. They travel with the skill set and are judged as part of it, not hidden as code truth.
    return { category: 'J', evidence: '运行时技能适配外壳的生成提示；随技能是否保留一起处置，须在消歧中由实际技能使用证明。' }
  }
  if (M_BY_ID[statement.id]) {
    const mechanism = M_BY_ID[statement.id]!
    return { category: 'M', evidence: MECHANISMS[mechanism], mechanism }
  }
  if (D_EVIDENCE[file.path]) return { category: 'D', evidence: D_EVIDENCE[file.path]! }
  if (file.path === 'skills/no-comments/references/comment-sicko.md') {
    return { category: 'J', evidence: 'Comment Sicko 的规范原文，无法由本插件行为测试或类型推出；作为随任务相关文档/技能参加消融。' }
  }
  return { category: 'J', evidence: '判断、流程、优先级、例子或面向其他宿主/工具的说明；本仓库没有不依赖模型自觉的等价强制机制，进入消融。' }
}

export function classifyInventory(inventory: TextInventory): TextInventory {
  const files = inventory.files.map(file => ({
    ...file,
    statements: file.statements.map(statement => {
      const result = classifyStatement(file, statement)
      return { ...statement, category: result.category, evidence: result.evidence, status: result.category === 'D' ? 'removed-duplicate' : result.category === 'M' ? 'replaced-by-mechanism' : 'pending-blind-ablation' }
    }),
  }))
  return { ...inventory, files }
}

export function applyRetention(inventory: TextInventory, retained: (file: TextFileRecord, statement: TextStatement) => boolean, reason: string): TextInventory {
  return {
    ...inventory,
    files: inventory.files.map(file => ({
      ...file,
      statements: file.statements.map(statement => statement.category === 'J'
        ? { ...statement, status: retained(file, statement) ? 'retained-blind' : 'deleted-blind', evidence: retained(file, statement) ? statement.evidence + ' ' + reason : statement.evidence + ' 预登记消融规则淘汰。' }
        : statement),
    })),
  }
}

export function inventoryByCategory(inventory: TextInventory): Record<string, { statements: number; bytes: number; files: number }> {
  const out: Record<string, { statements: number; bytes: number; files: number }> = {}
  for (const file of inventory.files) {
    const categories = new Set(file.statements.map(statement => statement.category ?? 'J'))
    for (const category of categories) {
      const rows = file.statements.filter(statement => (statement.category ?? 'J') === category)
      const current = out[category] ?? { statements: 0, bytes: 0, files: 0 }
      current.statements += rows.length
      current.bytes += rows.reduce((sum, row) => sum + Buffer.byteLength(row.text), 0)
      current.files += 1
      out[category] = current
    }
  }
  return out
}
