import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { SKILL_CATALOG } from '../src/shared/catalog.ts'
import { SKILL_GROUPS, dshSkillName, skillToken } from '../src/shared/types.ts'

const root = process.cwd()
const sourceIds = fs.readdirSync(path.join(root, 'skills'))
  .filter(id => fs.existsSync(path.join(root, 'skills', id, 'SKILL.md')))
  .sort()

describe('中文技能目录', () => {
  it('与 60 个正式源技能一一对应', () => {
    expect(SKILL_CATALOG).toHaveLength(60)
    expect(SKILL_CATALOG.map(entry => entry.id).sort()).toEqual(sourceIds)
    expect(new Set(SKILL_CATALOG.map(entry => entry.id)).size).toBe(60)
  })

  it('界面可见的标题与说明是中文，分组计数符合计划', () => {
    for (const entry of SKILL_CATALOG) {
      expect(entry.title, entry.id).toMatch(/[\u4e00-\u9fff]/u)
      expect(entry.summary, entry.id).toMatch(/[\u4e00-\u9fff]/u)
      expect(entry.keywords.length, entry.id).toBeGreaterThan(0)
      expect(SKILL_GROUPS.some(group => group.id === entry.group), entry.id).toBe(true)
      expect(dshSkillName(entry.id), entry.id).toMatch(/^pstack-[a-z0-9]+(?:-[a-z0-9]+)*$/)
      expect(skillToken(entry.id)).toBe('/pstack-' + entry.id)
    }
    const counts = Object.fromEntries(SKILL_GROUPS.map(group => [group.id, SKILL_CATALOG.filter(entry => entry.group === group.id).length]))
    expect(counts).toEqual({ start: 7, understand: 8, build: 10, review: 6, verify: 5, principles: 24 })
  })

  it('每个直接依赖都是正式技能，且包含关键的联动关系', () => {
    const ids = new Set(sourceIds)
    for (const entry of SKILL_CATALOG) {
      for (const dependency of entry.dependencies) {
        expect(ids.has(dependency), entry.id + ' -> ' + dependency).toBe(true)
        expect(dependency, entry.id).not.toBe(entry.id)
      }
      expect(new Set(entry.dependencies).size, entry.id).toBe(entry.dependencies.length)
    }
    const deps = (id: string) => SKILL_CATALOG.find(entry => entry.id === id)?.dependencies ?? []
    expect(deps('teach')).toEqual(expect.arrayContaining(['how', 'why', 'unslop']))
    expect(deps('architect')).toContain('arena')
    expect(deps('ketchup-video')).toEqual(expect.arrayContaining(['ketchup', 'bro']))
    expect(deps('blast-radius')).toEqual(expect.arrayContaining(['arena', 'how', 'why', 'unslop']))
    expect(deps('technical-writing')).toContain('unslop')
    expect(deps('principle-explain-the-number')).toContain('benchmark-checklist')
    expect(deps('principle-type-system-discipline')).toContain('typescript-best-practices')
    expect(deps('poteto-mode').filter(id => id.startsWith('principle-'))).toHaveLength(24)
  })

  it('只给确实依赖外部工具或服务的条目加提醒，条件与工具名称准确', () => {
    const external = Object.fromEntries(SKILL_CATALOG.filter(entry => entry.externalTools).map(entry => [entry.id, entry.externalTools]))
    expect(external).toEqual({
      'teach': '图像生成（部分场景）',
      'ketchup-video': '视频渲染工具',
      'make-bot-ui': 'Grok Bot webhook 与 Tailscale',
      'create-formal-verification-skill': '项目对应的验证器（如 TLC、Lean 4、SMT）',
      'maintain-formal-verification-skill': '项目对应的验证器（如 TLC、Lean 4、SMT）',
      'statechart': 'TLC 或 Lean 4',
    })
    for (const entry of SKILL_CATALOG) expect(entry.externalTools === undefined || entry.externalTools.trim() !== '', entry.id).toBe(true)
    const byId = (id: string) => SKILL_CATALOG.find(entry => entry.id === id)
    expect(byId('make-bot-ui')?.note).toContain('update_state')
    expect(byId('statechart')?.note).toBeUndefined()
  })
})
