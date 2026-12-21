import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { SKILL_CATALOG } from '../src/shared/catalog.ts'
import { SKILL_GROUPS, dshSkillName, skillToken } from '../src/shared/types.ts'
import { loadSkillCatalog } from '../src/host/generator.ts'

const root = process.cwd()
const sourceIds = fs.existsSync(path.join(root, 'skills')) ? fs.readdirSync(path.join(root, 'skills'))
  .filter(id => fs.existsSync(path.join(root, 'skills', id, 'SKILL.md'))).sort() : []

describe('中文技能目录', () => {
  it('是结构化源目录的生成投影，并与现存正式技能一一对应', () => {
    expect(SKILL_CATALOG).toEqual(loadSkillCatalog(root))
    expect(SKILL_CATALOG.map(entry => entry.id).sort()).toEqual(sourceIds)
    expect(new Set(SKILL_CATALOG.map(entry => entry.id)).size).toBe(SKILL_CATALOG.length)
  })

  it('界面可见的标题与说明是中文，分组、名称和搜索 token 合法', () => {
    const counts = Object.fromEntries(SKILL_GROUPS.map(group => [group.id, 0]))
    for (const entry of SKILL_CATALOG) {
      expect(entry.title, entry.id).toMatch(/[\u4e00-\u9fff]/u)
      expect(entry.summary, entry.id).toMatch(/[\u4e00-\u9fff]/u)
      expect(entry.keywords.length, entry.id).toBeGreaterThan(0)
      expect(SKILL_GROUPS.some(group => group.id === entry.group), entry.id).toBe(true)
      expect(dshSkillName(entry.id), entry.id).toMatch(/^pstack-[a-z0-9]+(?:-[a-z0-9]+)*$/)
      expect(skillToken(entry.id)).toBe('/pstack-' + entry.id)
      counts[entry.group] = (counts[entry.group] ?? 0) + 1
    }
    expect(Object.values(counts).reduce((sum, count) => sum + count, 0)).toBe(SKILL_CATALOG.length)
  })

  it('每个直接依赖都是现存条目，无自依赖或重复依赖', () => {
    const ids = new Set(SKILL_CATALOG.map(entry => entry.id))
    for (const entry of SKILL_CATALOG) {
      for (const dependency of entry.dependencies) {
        expect(ids.has(dependency), entry.id + ' -> ' + dependency).toBe(true)
        expect(dependency, entry.id).not.toBe(entry.id)
      }
      expect(new Set(entry.dependencies).size, entry.id).toBe(entry.dependencies.length)
    }
  })

  it('外部工具提醒是可选非空文案，只有声明过的条目携带', () => {
    for (const entry of SKILL_CATALOG) {
      expect(entry.externalTools === undefined || entry.externalTools.trim() !== '', entry.id).toBe(true)
      expect(entry.note === undefined || entry.note.trim() !== '', entry.id).toBe(true)
    }
  })
})
