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

  it('每份副本保留原文与调用策略，不注入额外约定或结论文本', () => {
    for (const entry of SKILL_CATALOG) {
      const source = fs.readFileSync(path.join(root, 'skills', entry.id, 'SKILL.md'), 'utf8')
      const generated = fs.readFileSync(path.join(runtime, 'skills', entry.id, 'SKILL.md'), 'utf8')
      const parsed = parseMarkdown(generated)
      expect(parsed.meta.name, entry.id).toBe('pstack-' + entry.id)
      expect(parsed.meta['user-invocable'], entry.id).toBe('true')
      expect(parsed.meta['disable-model-invocation'], entry.id).toBe('true')
      expect(parsed.meta.description, entry.id).toContain(entry.title)
      expect(parsed.body.trim(), entry.id).toBe(parseMarkdown(source).body.trim())
      expect(parsed.body, entry.id).not.toContain('## DSH 运行约定')
    }
  })

  it('声明的直接依赖都在目录与运行时中存在，运行时不自行新增联动链接', () => {
    const ids = new Set(SKILL_CATALOG.map(entry => entry.id))
    for (const entry of SKILL_CATALOG) {
      for (const dependency of entry.dependencies) {
        expect(ids.has(dependency), entry.id + ' -> ' + dependency).toBe(true)
        expect(fs.existsSync(path.join(runtime, 'skills', dependency, 'SKILL.md'))).toBe(true)
      }
      const body = parseMarkdown(fs.readFileSync(path.join(runtime, 'skills', entry.id, 'SKILL.md'), 'utf8')).body
      expect(body).not.toContain('### 直接联动技能')
    }
  })

  it('只复制技能专属资源和仍存在的结构化附带文件，不留被淘汰的说明或代理文本', () => {
    for (const entry of SKILL_CATALOG) {
      const sourceDir = path.join(root, 'skills', entry.id)
      const targetDir = path.join(runtime, 'skills', entry.id)
      for (const item of fs.readdirSync(sourceDir)) {
        if (item === 'SKILL.md' || item === '.DS_Store') continue
        expect(fs.existsSync(path.join(targetDir, item)), entry.id + '/' + item).toBe(true)
      }
    }
    for (const rel of ['docs', 'agents']) {
      if (!fs.existsSync(path.join(root, rel))) expect(fs.existsSync(path.join(runtime, rel))).toBe(false)
    }
    if (!fs.existsSync(path.join(root, 'README.md'))) expect(fs.existsSync(path.join(runtime, 'README.md'))).toBe(false)
    for (const rel of ['agents/poteto-agent.md', 'skills/poteto-mode/worker.md']) {
      if (!fs.existsSync(path.join(root, rel))) expect(fs.existsSync(path.join(runtime, rel))).toBe(false)
    }
  })
})
