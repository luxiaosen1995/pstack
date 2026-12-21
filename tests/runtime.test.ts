import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { SKILL_CATALOG } from '../src/shared/catalog.ts'
import { parseMarkdown } from '../src/host/frontmatter.ts'
import { checkRuntimeFresh, computeSourceDigest } from '../src/host/generator.ts'
import { parseRuntimeManifest } from '../src/host/runtime-schema.ts'

const root = process.cwd()
const runtime = path.join(root, 'runtime')
const manifest = parseRuntimeManifest(fs.readFileSync(path.join(runtime, 'manifest.json'), 'utf8'))

describe('生成的运行时副本', () => {
  it('清单与当前目录、源技能和源摘要一致，允许候选文本集为空', () => {
    expect(manifest.skills).toHaveLength(SKILL_CATALOG.length)
    expect(manifest.skills.map(skill => skill.id).sort()).toEqual(SKILL_CATALOG.map(entry => entry.id).sort())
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
      for (const noDependency of SKILL_CATALOG.filter(item => !entry.dependencies.includes(item.id) && item.id !== entry.id)) {
        expect(adapter, entry.id + ' 的约定不应直接列出 ' + noDependency.id).not.toContain('](../' + noDependency.id + '/SKILL.md)')
      }
    }
  })

  it('复制技能专属资源；存在说明与代理文档时保留相对副本和适配标记', () => {
    for (const entry of SKILL_CATALOG) {
      const sourceDir = path.join(root, 'skills', entry.id)
      const targetDir = path.join(runtime, 'skills', entry.id)
      for (const item of fs.readdirSync(sourceDir)) {
        if (item === 'SKILL.md' || item === '.DS_Store') continue
        expect(fs.existsSync(path.join(targetDir, item)), entry.id + '/' + item).toBe(true)
      }
    }
    for (const rel of ['docs', 'agents']) {
      if (!fs.existsSync(path.join(root, rel))) continue
      for (const item of fs.readdirSync(path.join(root, rel))) expect(fs.existsSync(path.join(runtime, rel, item)), rel + '/' + item).toBe(true)
    }
    if (fs.existsSync(path.join(root, 'README.md'))) expect(fs.readFileSync(path.join(runtime, 'README.md'), 'utf8')).toBe(fs.readFileSync(path.join(root, 'README.md'), 'utf8'))
    for (const rel of ['agents/poteto-agent.md', 'skills/poteto-mode/worker.md']) {
      if (fs.existsSync(path.join(root, rel))) expect(fs.readFileSync(path.join(runtime, rel), 'utf8')).toContain('DSH 运行约定（pstack 生成）')
    }
  })
})
