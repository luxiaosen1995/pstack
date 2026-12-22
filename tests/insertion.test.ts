import { describe, expect, it } from 'vitest'
import { insertedSkillIds, planBatchTokenInsertion, planTokenInsertion, refreshedSelection } from '../src/shared/insertion.ts'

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


describe('批量组合引用规划', () => {
  type Selection = { readonly start: number; readonly end: number; readonly draftRev: number }
  const at = (point: number): Selection => ({ start: point, end: point, draftRev: 3 })

  function sequential(draft: string, selection: Selection, ids: readonly string[]): { text: string; next: string; inserted: string[]; skipped: string[]; invalid: string[] } {
    let current = draft
    const length = draft.length
    const start = Number.isFinite(selection.start) ? Math.trunc(selection.start) : length
    const end = Number.isFinite(selection.end) ? Math.trunc(selection.end) : start
    let point = Math.max(Math.max(0, Math.min(start, end, length)), Math.min(Math.max(start, end), length))
    const inserted: string[] = []
    const skipped: string[] = []
    const invalid: string[] = []
    const seen = new Set<string>()
    for (const id of ids) {
      if (seen.has(id)) continue
      seen.add(id)
      const plan = planTokenInsertion(current, { start: point, end: point, draftRev: selection.draftRev }, id)
      if (plan.kind === 'already') { skipped.push(id); continue }
      if (plan.kind === 'invalid') { invalid.push(id); continue }
      inserted.push(id)
      current = plan.nextDraft
      point = plan.span.start + plan.text.length
    }
    const from = Math.max(Math.max(0, Math.min(start, end, length)), Math.min(Math.max(start, end), length))
    return { text: current.slice(from, point), next: current, inserted, skipped, invalid }
  }

  it('与逐个选择未引用技能完全等价，支持行首、词中、行尾、空白和选区末尾', () => {
    const cases: readonly { readonly draft: string; readonly selection: Selection; readonly ids: readonly string[] }[] = [
      { draft: '', selection: at(0), ids: ['a', 'b'] },
      { draft: 'hello world', selection: at(0), ids: ['a', 'b', 'c'] },
      { draft: 'hello world', selection: at(5), ids: ['a', 'b'] },
      { draft: 'hello world', selection: { start: 7, end: 2, draftRev: 3 }, ids: ['b', 'a'] },
      { draft: 'do x', selection: { start: 0, end: 2, draftRev: 3 }, ids: ['a', 'b'] },
      { draft: 'tail\n', selection: at(4), ids: ['c', 'a'] },
      { draft: 'x\t  middle', selection: at(3), ids: ['a', 'b'] },
      { draft: '/pstack-a tail', selection: at(14), ids: ['a', 'b', 'a'] },
      { draft: 'prefix', selection: at(999), ids: ['a', 'b'] },
      { draft: 'prefix', selection: at(-5), ids: ['a', 'b'] },
    ]
    for (const item of cases) {
      const expected = sequential(item.draft, item.selection, item.ids)
      const actual = planBatchTokenInsertion(item.draft, item.selection, item.ids)
      expect(actual.kind).toBe(expected.inserted.length === 0 ? 'none' : 'insert')
      expect(actual.insertedIds).toEqual(expected.inserted)
      expect(actual.skippedIds).toEqual(expected.skipped)
      expect(actual.invalidIds).toEqual(expected.invalid)
      expect(actual.nextDraft).toBe(expected.next)
      expect(actual.text).toBe(expected.text)
      if (actual.kind === 'insert') {
        expect(item.draft.slice(0, actual.span.start) + actual.text + item.draft.slice(actual.span.start)).toBe(actual.nextDraft)
        expect(actual.nextDraft).toBe(expected.next)
      }
    }
  })

  it('跳过已引用，报告重复与非法 id，所有 token 都有空白边界', () => {
    const draft = '已有 /pstack-a 尾部'
    const plan = planBatchTokenInsertion(draft, at(7), ['b', 'a', 'b', 'Bad', 'c'])
    expect(plan.kind).toBe('insert')
    expect(plan.insertedIds).toEqual(['b', 'c'])
    expect(plan.skippedIds).toEqual(['a'])
    expect(plan.invalidIds).toEqual(['Bad'])
    expect(plan.nextDraft).toContain('/pstack-b')
    expect(plan.nextDraft).toContain('/pstack-c')
    for (const id of plan.insertedIds) expect(plan.nextDraft).toMatch(new RegExp('(?:^|\\s)/pstack-' + id + '(?=\\s|$)', 'u'))
    expect(plan.nextDraft).toContain('已有')
  })

  it('全部已引用、空列表或仅非法 id 时不产生可插入文本', () => {
    const all = planBatchTokenInsertion('x /pstack-a /pstack-b y', at(0), ['a', 'b'])
    expect(all).toMatchObject({ kind: 'none', text: '', insertedIds: [], skippedIds: ['a', 'b'], invalidIds: [] })
    expect(all.nextDraft).toBe('x /pstack-a /pstack-b y')
    for (const ids of [[], ['Bad', 'Also Bad'], ['/pstack-a']]) {
      const empty = planBatchTokenInsertion('不变', { start: 1, end: 2, draftRev: 9 }, ids)
      expect(empty.kind).toBe('none')
      expect(empty.nextDraft).toBe('不变')
      expect(empty.text).toBe('')
      expect(empty.span.draftRev).toBe(9)
    }
  })

  it('一次组合只返回一次文本，不修改原草稿字符串且序列化顺序稳定', () => {
    const draft = '开头'
    const plan = planBatchTokenInsertion(draft, at(draft.length), ['c', 'a', 'b'])
    expect(draft).toBe('开头')
    expect(plan.kind === 'insert' ? plan.insertedIds : []).toEqual(['c', 'a', 'b'])
    expect(plan.text.match(/\/pstack-c/gu)).toHaveLength(1)
    expect(plan.nextDraft.startsWith('开头 ')).toBe(true)
    expect(plan.nextDraft.indexOf('/pstack-c')).toBeLessThan(plan.nextDraft.indexOf('/pstack-a'))
    expect(plan.nextDraft.indexOf('/pstack-a')).toBeLessThan(plan.nextDraft.indexOf('/pstack-b'))
  })
})
