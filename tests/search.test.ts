import { describe, expect, it } from 'vitest'
import { FIXTURE_CATALOG } from './fixtures/catalog.ts'
import { searchSkills } from '../src/shared/search.ts'

describe('技能搜索', () => {
  it('空查询按目录顺序返回全部分组', () => {
    expect(searchSkills(FIXTURE_CATALOG, '')).toEqual([...FIXTURE_CATALOG])
    expect(searchSkills(FIXTURE_CATALOG, '   ')).toHaveLength(FIXTURE_CATALOG.length)
    expect(searchSkills(FIXTURE_CATALOG, '', 'principles').map(entry => entry.id)).toEqual(['principle-tests'])
  })

  it('可以搜中文用途、中文关键词和英文 id', () => {
    expect(searchSkills(FIXTURE_CATALOG, '讲解').map(entry => entry.id)).toContain('teach')
    expect(searchSkills(FIXTURE_CATALOG, 'TypeScript').map(entry => entry.id)).toContain('architect')
    expect(searchSkills(FIXTURE_CATALOG, 'ARCHITECT')[0]?.id).toBe('architect')
    expect(searchSkills(FIXTURE_CATALOG, '干净点')).toEqual([])
  })

  it('分组内搜索、多个词取交集、全角与大小写归一', () => {
    expect(searchSkills(FIXTURE_CATALOG, '验证', 'verify').every(entry => entry.group === 'verify')).toBe(true)
    expect(searchSkills(FIXTURE_CATALOG, '证明 检查').map(entry => entry.id)).toEqual(['verify-proof'])
    expect(searchSkills(FIXTURE_CATALOG, 'ＴＹＰＥＳＣＲＩＰＴ').map(entry => entry.id)).toContain('architect')
  })

  it('无结果返回空数组，不抛错', () => {
    expect(searchSkills(FIXTURE_CATALOG, '绝对不存在的技能关键词')).toEqual([])
  })

  it('可按声明的外部工具提醒检索，普通条目不受影响', () => {
    expect(searchSkills(FIXTURE_CATALOG, 'TLC').map(entry => entry.id)).toEqual(['verify-proof'])
    expect(searchSkills(FIXTURE_CATALOG, '本地浏览器').map(entry => entry.id)).toEqual(['verify-regression'])
    expect(searchSkills(FIXTURE_CATALOG, '外部服务').map(entry => entry.id)).toEqual(['outside-service'])
    expect(searchSkills(FIXTURE_CATALOG, '架构').map(entry => entry.id)).not.toContain('guide')
  })
})
