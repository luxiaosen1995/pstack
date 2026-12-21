import type { SkillCatalogEntry } from '../shared/types.ts'

export const ADAPTER_VERSION = 1

const CORE = [
  '你正在 DeepSeek Harness 中执行 pstack 运行时副本。原文的任务与规则不变，只把外壳差异按下面处理：',
  '',
  '- `Task`、`subagent_type`、`run_in_background` 对应 DSH 的 `subagent` / `subagent_fork`；模型选择只使用 DSH 当前可用的模型，不传 Cursor 的模型 slug。没有对应能力时沿用父模型并说明。',
  '- `AskQuestion` 对应 `ask_user_question`；待办清单对应 Timeline 工具（若可用），否则用普通计划记录。',
  '- Cursor 专属的配置路径、云代理、`cursor-team-kit`、Custom Mode 不在 DSH 中假定存在。Grok/Tailscale、TLC/Lean 等外部工具也只能在实际可用时使用；缺失时按正文的退化说明并如实告诉用户。',
  '- **技能联动是正常调用**：正文点名另一个 pstack 技能或写 `/技能名` 时，必须用读取工具完整打开对应的运行时 `SKILL.md`（包括下面列出的直接联动技能，以及原文相对链接指向的运行时副本），再按它的指示执行；不要调用 `skill` 工具尝试加载 pstack 技能，它们只对用户的显式调用开放。只读取正文明确要求或任务确实需要的联动技能，不要主动加载未点名的技能，也不要一次读完整个技能图。',
  '- 读取联动技能时继续使用它文件里的运行时副本；副本中的相对资源和下一层依赖链接同样有效。',
]

export function buildSkillAdapter(entry: SkillCatalogEntry, all: readonly SkillCatalogEntry[]): string {
  const byId = new Map(all.map(item => [item.id, item]))
  const lines = ['## DSH 运行约定', '', ...CORE, '', '### 直接联动技能', '']
  if (entry.dependencies.length === 0) {
    lines.push('- 本技能没有声明直接联动技能。不要主动加载其它 pstack 技能。')
  } else {
    for (const dependency of entry.dependencies) {
      const target = byId.get(dependency)
      if (!target) throw new Error(`技能 ${entry.id} 的依赖 ${dependency} 不在目录中`)
      lines.push(`- [${dependency}（${target.title}）](../${dependency}/SKILL.md)：${target.summary}`)
    }
  }
  return lines.join('\n')
}

export function adaptAgentText(original: string): string {
  const note = [
    '> **DSH 运行约定（pstack 生成）**：你运行在 DeepSeek Harness 中。原文的 `Task`/`AskQuestion`/模型 slug/`cursor-team-kit` 等写法按 DSH 当前可用工具与模型翻译；没有等价物时沿用父模型或通用子代理并说明。需要运行其它 pstack 技能时，读取同级运行时 `skills/<原 id>/SKILL.md` 副本，不要调用只对用户开放的 `skill` 工具加载 pstack 技能。',
    '',
  ].join('\n')
  return note + original.replace(/^\uFEFF/u, '')
}
