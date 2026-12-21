import { describe, expect, it } from 'vitest'
import { SKILL_CATALOG } from '../src/shared/catalog.ts'
import { searchSkills } from '../src/shared/search.ts'

describe('技能搜索', () => {
  it('空查询按目录顺序返回全部分组', () => {
    expect(searchSkills(SKILL_CATALOG, '')).toEqual([...SKILL_CATALOG])
    expect(searchSkills(SKILL_CATALOG, '   ')).toHaveLength(60)
    expect(searchSkills(SKILL_CATALOG, '', 'principles')).toHaveLength(24)
  })

  it('可以搜中文用途、中文关键词和英文 id', () => {
    expect(searchSkills(SKILL_CATALOG, '讲解').map(entry => entry.id)).toContain('teach')
    expect(searchSkills(SKILL_CATALOG, 'TypeScript').map(entry => entry.id)).toContain('typescript-best-practices')
    expect(searchSkills(SKILL_CATALOG, 'ARCHITECT')[0]?.id).toBe('architect')
    expect(searchSkills(SKILL_CATALOG, '干净点').length).toBe(0)
    expect(searchSkills(SKILL_CATALOG, '去掉ai腔').map(entry => entry.id)).toContain('unslop')
  })

  it('分组内搜索、多个词取交集、全角与大小写归一', () => {
    expect(searchSkills(SKILL_CATALOG, '验证', 'verify').every(entry => entry.group === 'verify')).toBe(true)
    expect(searchSkills(SKILL_CATALOG, '提示词 改写').map(entry => entry.id)).toContain('sharpen')
    expect(searchSkills(SKILL_CATALOG, 'ＰＯＴＥＴＯ').map(entry => entry.id)).toContain('poteto-mode')
  })

  it('无结果返回空数组，不抛错', () => {
    expect(searchSkills(SKILL_CATALOG, '绝对不存在的技能关键词')).toEqual([])
  })

  it('可按外部工具提醒检索，普通条目不受影响', () => {
    expect(searchSkills(SKILL_CATALOG, 'TLC').map(entry => entry.id)).toEqual(expect.arrayContaining([
      'statechart', 'create-formal-verification-skill', 'maintain-formal-verification-skill',
    ]))
    expect(searchSkills(SKILL_CATALOG, 'SMT').map(entry => entry.id)).not.toContain('bro')
    expect(searchSkills(SKILL_CATALOG, 'Grok').map(entry => entry.id)).toContain('make-bot-ui')
    expect(searchSkills(SKILL_CATALOG, '图像生成').map(entry => entry.id)).toEqual(['teach'])
    expect(searchSkills(SKILL_CATALOG, '视频渲染').map(entry => entry.id)).toEqual(['ketchup-video'])
  })
})
