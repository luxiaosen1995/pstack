import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { SKILL_CATALOG } from '../src/shared/catalog.ts'
import { buildSkillAdapter } from '../src/host/adapter.ts'
import { parseMarkdown } from '../src/host/frontmatter.ts'
import { checkRuntimeFresh, computeSourceDigest } from '../src/host/generator.ts'
import { parseRuntimeManifest } from '../src/host/runtime-schema.ts'

const root = process.cwd()
const runtime = path.join(root, 'runtime')
const manifest = parseRuntimeManifest(fs.readFileSync(path.join(runtime, 'manifest.json'), 'utf8'))

describe('生成的运行时副本', () => {
  it('清单与当前目录、源技能和源摘要一致', () => {
    expect(SKILL_CATALOG).toHaveLength(60)
    expect(manifest.skills).toHaveLength(SKILL_CATALOG.length)
    expect(manifest.skills.map(skill => skill.id).sort()).toEqual(SKILL_CATALOG.map(entry => entry.id).sort())
    expect(manifest.sourceDigest).toBe(computeSourceDigest(root))
    expect(checkRuntimeFresh(root).ok).toBe(true)
  }, 20_000)

  it('每份副本带准确的 DSH 原生桥约定，完整保留技能原文', () => {
    for (const entry of SKILL_CATALOG) {
      const source = fs.readFileSync(path.join(root, 'skills', entry.id, 'SKILL.md'), 'utf8')
      const generated = fs.readFileSync(path.join(runtime, 'skills', entry.id, 'SKILL.md'), 'utf8')
      const parsed = parseMarkdown(generated)
      expect(parsed.meta.name, entry.id).toBe('pstack-' + entry.id)
      expect(parsed.meta['user-invocable'], entry.id).toBe('true')
      expect(parsed.meta['disable-model-invocation'], entry.id).toBe('true')
      expect(parsed.meta.description, entry.id).toContain(entry.title)
      expect(parsed.body, entry.id).toBe(buildSkillAdapter(entry, SKILL_CATALOG).trim() + '\n\n---\n\n' + parseMarkdown(source).body.trim())
      expect(parsed.body, entry.id).toContain(parseMarkdown(source).body.trim())
      expect(parsed.body, entry.id).toContain('## DSH 运行约定')
    }
  })

  it('只列出目录声明的直接联动技能，不提前展开传递闭包', () => {
    for (const entry of SKILL_CATALOG) {
      const adapter = buildSkillAdapter(entry, SKILL_CATALOG)
      const links = [...adapter.matchAll(/\]\(\.\.\/([^/]+)\/SKILL\.md\)/gu)].map(match => match[1])
      expect(links, entry.id).toEqual([...entry.dependencies])
      for (const dependency of entry.dependencies) {
        expect(fs.existsSync(path.join(runtime, 'skills', dependency, 'SKILL.md'))).toBe(true)
      }
    }
  })

  it('复制全部技能专属资源和已恢复的说明、代理文件，不留下已淘汰的重复提示', () => {
    for (const entry of SKILL_CATALOG) {
      const sourceDir = path.join(root, 'skills', entry.id)
      const targetDir = path.join(runtime, 'skills', entry.id)
      for (const item of fs.readdirSync(sourceDir)) {
        if (item === 'SKILL.md' || item === '.DS_Store') continue
        expect(fs.existsSync(path.join(targetDir, item)), entry.id + '/' + item).toBe(true)
      }
    }
    for (const rel of ['docs', 'agents', 'README.md', 'agents/poteto-agent.md', 'agents/comment-sicko.md', 'skills/poteto-mode/worker.md']) {
      expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
      expect(fs.existsSync(path.join(runtime, rel)), 'runtime/' + rel).toBe(true)
    }
    expect(fs.existsSync(path.join(runtime, 'skills/no-comments/references/comment-sicko.md'))).toBe(true)
    expect(fs.readFileSync(path.join(runtime, 'skills/no-comments/references/comment-sicko.md'), 'utf8')).toBe(fs.readFileSync(path.join(root, 'agents/comment-sicko.md'), 'utf8'))
  })
})
