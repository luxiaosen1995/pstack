import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { SKILL_CATALOG } from '../src/shared/catalog.ts'
import { parseMarkdown } from '../src/host/frontmatter.ts'
import { checkRuntimeFresh, computeSourceDigest } from '../src/host/generator.ts'

const root = process.cwd()
const runtime = path.join(root, 'runtime')
const manifest = JSON.parse(fs.readFileSync(path.join(runtime, 'manifest.json'), 'utf8'))

describe('生成的运行时副本', () => {
  it('包含 60 个技能，清单与目录一致且摘要匹配当前源', () => {
    expect(manifest.skills).toHaveLength(60)
    expect(manifest.skills.map((skill: any) => skill.id).sort()).toEqual(SKILL_CATALOG.map(entry => entry.id).sort())
    expect(manifest.sourceDigest).toBe(computeSourceDigest(root))
    expect(checkRuntimeFresh(root).ok).toBe(true)
  })

  it('每份副本都有 pstack-* 名称、仅用户调用策略、DSH 约定，并保留完整原文', () => {
    for (const entry of SKILL_CATALOG) {
      const source = fs.readFileSync(path.join(root, 'skills', entry.id, 'SKILL.md'), 'utf8')
      const generated = fs.readFileSync(path.join(runtime, 'skills', entry.id, 'SKILL.md'), 'utf8')
      const parsed = parseMarkdown(generated)
      expect(parsed.meta.name, entry.id).toBe('pstack-' + entry.id)
      expect(parsed.meta['user-invocable'], entry.id).toBe('true')
      expect(parsed.meta['disable-model-invocation'], entry.id).toBe('true')
      expect(parsed.meta.description, entry.id).toContain(entry.title)
      expect(parsed.body, entry.id).toContain('## DSH 运行约定')
      expect(parsed.body, entry.id).toContain('### 直接联动技能')
      const originalBody = parseMarkdown(source).body
      expect(parsed.body.endsWith(originalBody), entry.id).toBe(true)
    }
  })

  it('直接依赖都有运行时链接，落点存在且不含全部传递闭包', () => {
    for (const entry of SKILL_CATALOG) {
      const body = parseMarkdown(fs.readFileSync(path.join(runtime, 'skills', entry.id, 'SKILL.md'), 'utf8')).body
      const adapter = body.split('\n\n---\n\n')[0] ?? ''
      expect(adapter, entry.id).toContain('### 直接联动技能')
      for (const dependency of entry.dependencies) {
        expect(adapter, entry.id + ' -> ' + dependency).toContain('](../' + dependency + '/SKILL.md)')
        expect(fs.existsSync(path.join(runtime, 'skills', dependency, 'SKILL.md'))).toBe(true)
      }
      // 原文自己可能顺带提到别的技能；这里只校验生成的直接联动清单不铺开传递闭包。
      for (const noDependency of SKILL_CATALOG.filter(item => !entry.dependencies.includes(item.id) && item.id !== entry.id)) {
        expect(adapter, entry.id + ' 的约定不应直接列出 ' + noDependency.id).not.toContain('](../' + noDependency.id + '/SKILL.md)')
      }
    }
    const teach = parseMarkdown(fs.readFileSync(path.join(runtime, 'skills', 'teach', 'SKILL.md'), 'utf8')).body
    expect(teach).toContain('../how/SKILL.md')
    expect(teach).toContain('../why/SKILL.md')
    const how = parseMarkdown(fs.readFileSync(path.join(runtime, 'skills', 'how', 'SKILL.md'), 'utf8')).body
    expect(how).toContain('## DSH 运行约定')
  })

  it('复制了 playbook、references、docs、agents 等相对资源，且 DSH 约定也覆盖代理说明', () => {
    for (const rel of [
      'skills/poteto-mode/playbooks/feature.md',
      'skills/poteto-mode/worker.md',
      'skills/teach/agents/openai.yaml',
      'docs/guide/01-setup.md',
      'agents/poteto-agent.md',
      'agents/comment-sicko.md',
      'README.md',
    ]) expect(fs.existsSync(path.join(runtime, rel)), rel).toBe(true)
    expect(fs.readFileSync(path.join(runtime, 'agents', 'poteto-agent.md'), 'utf8')).toContain('DSH 运行约定（pstack 生成）')
    expect(fs.readFileSync(path.join(runtime, 'skills', 'poteto-mode', 'worker.md'), 'utf8')).toContain('DSH 运行约定（pstack 生成）')
  })
})

