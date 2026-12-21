import { describe, expect, it } from 'vitest'
import { insertedSkillIds, planTokenInsertion, refreshedSelection } from '../src/shared/insertion.ts'

const at = (start: number, end = start, draftRev = 7) => ({ start, end, draftRev })

describe('无损插入技能引用', () => {
  it('空草稿与词尾自动补足原生 token 所需空白', () => {
    expect(planTokenInsertion('', at(0), 'teach')).toMatchObject({ kind: 'insert', text: '/pstack-teach ', nextDraft: '/pstack-teach ' })
    expect(planTokenInsertion('请帮我', at(3), 'architect')).toMatchObject({ kind: 'insert', nextDraft: '请帮我 /pstack-architect ' })
    expect(planTokenInsertion('请帮我 ', at(4), 'architect')).toMatchObject({ kind: 'insert', nextDraft: '请帮我 /pstack-architect ' })
  })

  it('词中插入不拆坏 token，已有换行和空白不被重复添加', () => {
    expect(planTokenInsertion('ab', at(1), 'bro')).toMatchObject({ kind: 'insert', nextDraft: 'a /pstack-bro b' })
    expect(planTokenInsertion('第一段\n第二段', at(4), 'how')).toMatchObject({ kind: 'insert', nextDraft: '第一段\n/pstack-how 第二段' })
  })

  it('有选区时插在选区末尾，保留选中文字', () => {
    const result = planTokenInsertion('hello world', at(0, 5), 'how')
    expect(result).toMatchObject({ kind: 'insert', text: ' /pstack-how', nextDraft: 'hello /pstack-how world' })
    if (result.kind === 'insert') {
      expect(result.span).toEqual({ start: 5, end: 5, draftRev: 7 })
      expect(result.nextDraft.includes('hello')).toBe(true)
    }
  })

  it('重复 token 不再添加，非法 id 被拒绝', () => {
    expect(planTokenInsertion('/pstack-teach 请解释', at(0), 'teach')).toEqual({ kind: 'already', token: '/pstack-teach' })
    expect(planTokenInsertion('x /pstack-bro y', at(0), 'bro')).toEqual({ kind: 'already', token: '/pstack-bro' })
    expect(planTokenInsertion('', at(0), 'Not Valid!')).toEqual({ kind: 'invalid' })
    expect(planTokenInsertion('', at(0), '../teach')).toEqual({ kind: 'invalid' })
  })

  it('扫描草稿只认空白边界的 pstack token，并去重保序', () => {
    expect(insertedSkillIds('/pstack-teach /pstack-how\n/pstack-teach')).toEqual(['teach', 'how'])
    expect(insertedSkillIds('x/pstack-teach')).toEqual([])
    expect(insertedSkillIds('/pstack-teach,')).toEqual([])
    expect(insertedSkillIds('正文 /pstack-bro 结尾')).toEqual(['bro'])
  })

  it('重试时使用草稿末尾的新修订号', () => {
    expect(refreshedSelection('新的草稿', 12)).toEqual({ start: 4, end: 4, draftRev: 12 })
  })
})

