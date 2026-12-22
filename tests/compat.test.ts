import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { SKILL_CATALOG } from '../src/shared/catalog.ts'
import { ADAPTER_VERSION, buildSkillAdapter } from '../src/host/adapter.ts'
import { INTERRUPT_TOOL, MODELS_TOOL, ROLES_TOOL, SUBAGENT_TOOL } from '../src/host/bridge/index.ts'
import { parseMarkdown } from '../src/host/frontmatter.ts'

const root = process.cwd()

function rec(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error('expected JSON object')
  return Object.fromEntries(Object.entries(value))
}

describe('恢复的旧语料与审计边界', () => {
  it('批准恢复的范围和 1407 条路径计数有记录，历史 C 结论保留而不是伪装成新测量', () => {
    const followUp = rec(JSON.parse(fs.readFileSync('audit/agent-text/followup-scope.json', 'utf8')))
    expect(followUp.approval).toMatchObject({ userInstruction: '批准恢复全部旧文档并实现原生 DSH 工具桥接' })
    expect(followUp.historicalState).toMatchObject({ commit: 'f017d7585893051407a4ccc53ea07f6642a6cb1f' })
    expect(followUp.restoredSource).toMatchObject({ commit: '19fd1b2a487d9b22c4055d694891423cdede12fb' })
    expect(followUp.restorationCommit).toMatchObject({ commit: 'c00654447c911d0c46f0ae71589c2bf075b0ef9f' })
    const restored = rec(followUp.restored)
    expect(restored.pathCount).toBe(1407)
    const counts = rec(restored.pathCountsByPrefix)
    expect(counts.runtime).toBe(690)
    expect(counts.skills).toBe(665)
    expect(counts.docs).toBe(22)
    let sum = 0
    for (const value of Object.values(counts)) { if (typeof value !== 'number') throw new Error('count must be numeric'); sum += value }
    expect(sum).toBe(1407)
    const retention = rec(JSON.parse(fs.readFileSync('audit/agent-text/retention.json', 'utf8')))
    expect(retention.tier).toBe('C-restored-followup')
    expect(retention).toMatchObject({ historicalTier: 'C', historicalDecision: { tier: 'C', retainedPrefixes: ['AGENTS.md'] } })
    const prefixes = retention.retainedPrefixes
    if (!Array.isArray(prefixes)) throw new Error('retainedPrefixes must be an array')
    for (const expected of ['skills/', 'docs/', 'agents/', 'automations/', 'assets/', '.cursor-plugin/']) expect(prefixes).toContain(expected)
    expect(String(retention.reason)).toContain('恢复')
    expect(fs.readFileSync('audit/agent-text/README.md', 'utf8')).toContain('历史记录')
  })

  it('除候选已自行清理的两处外，冻结盘点中的旧技能/文档/代理/自动化全部仍在源码树', () => {
    const inventory = rec(JSON.parse(fs.readFileSync('audit/agent-text/source-inventory.json', 'utf8')))
    expect(rec(inventory.totals)).toMatchObject({ files: 229, markdownFiles: 169, markdownBytes: 618299, configFiles: 60, statements: 7546 })
    const files = inventory.files
    if (!Array.isArray(files)) throw new Error('inventory.files must be array')
    const missing: string[] = []
    for (const item of files) {
      const row = rec(item)
      if (typeof row.path !== 'string') throw new Error('inventory path must be string')
      if (!fs.existsSync(path.join(root, row.path))) missing.push(row.path)
    }
    expect(missing.sort()).toEqual(['docs/dsh/test-plan.md', 'skills/no-comments/references/comment-sicko.md'])
    const followUp = rec(JSON.parse(fs.readFileSync('audit/agent-text/followup-scope.json', 'utf8')))
    const omissions = followUp.historicalInventoryOmissions
    if (!Array.isArray(omissions)) throw new Error('omissions must be array')
    expect(omissions.map(item => rec(item).path).sort()).toEqual(missing.sort())
    expect(fs.existsSync('docs/dsh/test-plan.md')).toBe(false)
    expect(fs.existsSync('runtime/skills/no-comments/references/comment-sicko.md')).toBe(true)
  })

  it('保留的指南、代理、自动化、资产与镜像仍存在，根 README 是 scoped DSH 发布入口并明确来源', () => {
    const required = [
      '.cursor-plugin/plugin.json', 'LOCALIZATION.md', 'MIRROR.md', 'SYNC-LOG.md', 'README.md',
      'agents/comment-sicko.md', 'agents/poteto-agent.md',
      'assets/logo.png', 'assets/readme/banner.png', 'assets/readme/flow.png',
      'assets/readme/ui-preview.png', 'assets/readme/ui-confirm.png', 'assets/readme/ui-combos.png', 'assets/readme/ui-demo.gif',
      'automations/benny/FOR_AGENTS.md', 'automations/benny/templates/triage-automation-prompt.md',
      'docs/guide/01-setup.md', 'docs/guide/10-recipes-and-pitfalls.md', 'docs/harness/antigravity.md', 'docs/harness/claude-code.md', 'docs/harness/hermes.md',
      'mirror-assets/codex-policy.py', 'mirror-assets/header-light.svg', 'scripts/agent-text/sync-agent-prompts.ts',
      'skills/poteto-mode/worker.md', 'skills/poteto-mode/playbooks/eval.md', 'skills/poteto-mode/references/bugbot-triage.md',
      'runtime/docs/harness/hermes.md', 'runtime/agents/poteto-agent.md',
    ]
    for (const rel of required) expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
    const readme = fs.readFileSync('README.md', 'utf8')
    expect(readme).toContain('assets/readme/banner.png')
    expect(readme).toContain('assets/readme/flow.png')
    for (const asset of ['ui-preview.png', 'ui-confirm.png', 'ui-combos.png', 'ui-demo.gif']) {
      expect(readme).toContain('assets/readme/' + asset)
    }
    for (const phrase of [
      '@luxiaosen1995/dsh-pstack', 'Poteto（Lauren Tan，社区常称“土豆姐”）',
      'cursor/plugins/tree/main/pstack', 'backnotprop/pstack', '复刻与简体中文汉化',
      'DSH 原生适配', '非官方', '0.15.51', '0.1.0', 'npm 渠道尚未上架',
      '不把 60 份技能全量注入', '普通对话注入 0 项', '按需加载',
      '中文搜索与分组', '勾选与确认', '组合复用', '先看摘录', '原生工具桥',
      '从 GitHub Release 安装', "add 'file:C:/path/to/luxiaosen1995-dsh-pstack-0.1.0.tgz'",
    ]) expect(readme, phrase).toContain(phrase)
    for (const rel of ['./docs/harness/dsh.md', './docs/dsh/ui-followup-validation.md', './LOCALIZATION.md', './LICENSE']) {
      expect(readme, rel).toContain(rel)
      expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
    }
    const pkg = rec(JSON.parse(fs.readFileSync('package.json', 'utf8')))
    expect(pkg).toMatchObject({
      name: '@luxiaosen1995/dsh-pstack', version: '0.1.0', private: false, license: 'MIT',
      publishConfig: { access: 'public' },
      homepage: 'https://github.com/luxiaosen1995/pstack#readme',
      repository: { type: 'git', url: 'git+https://github.com/luxiaosen1995/pstack.git' },
    })
    expect(fs.readFileSync('cordis.patch.yml', 'utf8')).toContain('name: "@luxiaosen1995/dsh-pstack"')
    expect(fs.readFileSync('lib/client.js', 'utf8')).toContain('id: "@luxiaosen1995/dsh-pstack"')
    expect(rec(JSON.parse(fs.readFileSync('runtime/manifest.json', 'utf8'))).generator).toBe('dsh-pstack')
    expect(fs.readFileSync('runtime/docs/guide/09-make-it-yours.md', 'utf8')).toBe(fs.readFileSync('docs/guide/09-make-it-yours.md', 'utf8'))
    expect(fs.readFileSync('runtime/agents/comment-sicko.md', 'utf8')).toBe(fs.readFileSync('agents/comment-sicko.md', 'utf8'))
  })
})

describe('DSH 适配约定与原文保留', () => {
  it('版本 2 只输出当前真实工具与边界，不再包含旧适配函数或 Cursor 自动加载要求', () => {
    expect(ADAPTER_VERSION).toBe(2)
    expect(fs.readFileSync('src/host/adapter.ts', 'utf8')).not.toContain('adaptAgentText')
    const adapter = buildSkillAdapter(SKILL_CATALOG[0] ?? (() => { throw new Error('empty catalog') })(), SKILL_CATALOG)
    expect(adapter).toContain('## DSH 运行约定')
    expect(adapter).toContain('pstack_subagent')
    expect(adapter).toContain('role')
    expect(adapter).toContain('没有 \`subagent_type\`、\`run_in_background\`、\`readonly\`、\`isolation\` 或 \`resume\` 字段')
    expect(adapter).toContain('角色是职责，不自动加载技能')
    expect(adapter).toContain('pstack_interrupt')
    expect(adapter).toContain('只发出停止请求')
    expect(adapter).toContain('pstack_models')
    expect(adapter).toContain('pstack_roles')
    expect(adapter).toContain('显式路由优先，否则用角色配置，再没有就继承父会话')
    expect(adapter).toContain('ask_user_question')
    expect(adapter).toContain('不要调用原生 \`skill\` 工具加载 pstack')
    expect(adapter).toContain('绝不假报')
    expect(adapter).not.toContain('建议给 Task 传 subagent_type')
  })

  it('四个原生桥工具名稳定，文档与适配约定引用同一组名字', () => {
    expect([SUBAGENT_TOOL, INTERRUPT_TOOL, MODELS_TOOL, ROLES_TOOL]).toEqual(['pstack_subagent', 'pstack_interrupt', 'pstack_models', 'pstack_roles'])
    const docs = fs.readFileSync('docs/harness/dsh.md', 'utf8')
    for (const name of [SUBAGENT_TOOL, INTERRUPT_TOOL, MODELS_TOOL, ROLES_TOOL]) expect(docs).toContain(name)
  })

  it('每份运行时副本保留原文后缀，适配只在前言和链接清单，不把未声明技能展开为直接联动', () => {
    for (const entry of SKILL_CATALOG) {
      const sourceBody = parseMarkdown(fs.readFileSync(path.join(root, 'skills', entry.id, 'SKILL.md'), 'utf8')).body
      const runtimeBody = parseMarkdown(fs.readFileSync(path.join(root, 'runtime/skills', entry.id, 'SKILL.md'), 'utf8')).body
      const adapter = buildSkillAdapter(entry, SKILL_CATALOG)
      expect(runtimeBody, entry.id).toBe(adapter.trim() + '\n\n---\n\n' + sourceBody.trim())
      const links = [...adapter.matchAll(/\]\(\.\.\/([^/]+)\/SKILL\.md\)/gu)].map(match => match[1])
      expect(links, entry.id).toEqual([...entry.dependencies])
    }
    const figure = SKILL_CATALOG.find(entry => entry.id === 'figure-it-out')
    if (figure === undefined) throw new Error('missing figure-it-out')
    expect(figure.dependencies).toContain('architect')
    expect(figure.dependencies).not.toContain('arena')
    expect(buildSkillAdapter(figure, SKILL_CATALOG)).not.toContain('../arena/SKILL.md')
    const architect = SKILL_CATALOG.find(entry => entry.id === 'architect')
    if (architect === undefined) throw new Error('missing architect')
    expect(buildSkillAdapter(architect, SKILL_CATALOG)).toContain('../arena/SKILL.md')
  })

  it('六条外部工具警告和后门退化说明没有被语料恢复误删，也不增加虚假的原生能力', () => {
    const external = SKILL_CATALOG.filter(entry => entry.externalTools !== undefined).map(entry => entry.id).sort()
    expect(external).toEqual(['create-formal-verification-skill', 'ketchup-video', 'maintain-formal-verification-skill', 'make-bot-ui', 'statechart', 'teach'])
    const bot = SKILL_CATALOG.find(entry => entry.id === 'make-bot-ui')
    expect(bot?.note).toContain('update_state')
    expect(bot?.note).toContain('SendToUser')
    expect(bot?.note).toContain('DSH 当前没有对应工具')
    const adapter = buildSkillAdapter(bot ?? (() => { throw new Error('missing bot entry') })(), SKILL_CATALOG)
    expect(adapter).toContain('Cursor 的配置路径、云代理、Bugbot、Automations')
    expect(adapter).toContain('update_state')
    expect(adapter).toContain('SendToUser')
    expect(adapter).toContain('绝不假报')
    expect(adapter).toContain('插件不安装或伪造它们')
  })
})
