import { describe, expect, it } from 'vitest'
import {
  COMBO_STORAGE_KEY, MAX_COMBOS, MAX_COMBO_NAME_CHARS, comboErrorMessage, createCombo, createComboId, deleteCombo,
  loadComboStore, normalizeComboName, parseComboStore, renameCombo, saveComboStore, serializeComboStore, setComboMembers,
  type ComboStore, type SkillCombo, type StorageLike,
} from '../src/shared/combos.ts'

const CATALOG = ['a', 'b', 'c'] as const

class MemoryStorage implements StorageLike {
  readonly data = new Map<string, string>()
  getItem(key: string): string | null { return this.data.get(key) ?? null }
  setItem(key: string, value: string): void { this.data.set(key, value) }
}

function withCombo(): { store: ComboStore; combo: SkillCombo } {
  const result = createCombo({ version: 1, combos: [] }, '发布前检查', ['a', 'b'], CATALOG, 'c1')
  if (!result.ok) throw new Error(result.message)
  return result.value
}

describe('自定义组合纯数据层', () => {
  it('规范化名称、按 Unicode 计长、忽略英文大小写查重，保留成员顺序并去重', () => {
    expect(normalizeComboName('  发布\n  前   检查  ')).toBe('发布 前 检查')
    const spaced = createCombo({ version: 1, combos: [] }, '  发布\n  前   检查  ', ['a'], CATALOG, 'spaced')
    expect(spaced.ok && spaced.value.combo.name).toBe('发布 前 检查')
    const plan = createCombo({ version: 1, combos: [] }, 'Plan', ['b', 'a', 'b'], CATALOG, 'c1')
    expect(plan.ok).toBe(true)
    const duplicate = createCombo(plan.ok ? plan.value.store : { version: 1, combos: [] }, ' plan ', ['a'], CATALOG, 'c2')
    expect(duplicate).toMatchObject({ ok: false, code: 'name-duplicate' })
    expect(createCombo({ version: 1, combos: [] }, '字'.repeat(MAX_COMBO_NAME_CHARS), ['a'], CATALOG, 'c1').ok).toBe(true)
    expect(createCombo({ version: 1, combos: [] }, '字'.repeat(MAX_COMBO_NAME_CHARS + 1), ['a'], CATALOG, 'c1')).toMatchObject({ ok: false, code: 'name-too-long' })
    expect(createCombo({ version: 1, combos: [] }, '   ', ['a'], CATALOG, 'c1')).toMatchObject({ ok: false, code: 'name-empty' })
  })

  it('创建要求至少一个真实成员，拒绝未知成员、重复 id 与超过 50 条', () => {
    expect(createCombo({ version: 1, combos: [] }, '空', [], CATALOG, 'c1')).toMatchObject({ ok: false, code: 'no-members' })
    expect(createCombo({ version: 1, combos: [] }, '坏', ['a', 'missing'], CATALOG, 'c1')).toMatchObject({ ok: false, code: 'invalid-member' })
    expect(createCombo(combos().store, '另一条', ['a'], CATALOG, 'c1')).toMatchObject({ ok: false, code: 'invalid-id' })
    let store: ComboStore = { version: 1, combos: [] }
    for (let index = 0; index < MAX_COMBOS; index += 1) {
      const result = createCombo(store, '组合 ' + index, ['a'], CATALOG, 'id-' + index)
      if (!result.ok) throw new Error(result.message)
      store = result.value.store
    }
    expect(store.combos).toHaveLength(MAX_COMBOS)
    expect(createCombo(store, '再来一个', ['a'], CATALOG, 'overflow')).toMatchObject({ ok: false, code: 'too-many' })
    expect(createComboId(store.combos)).toMatch(/^combo-/u)
    expect(store.combos.some(combo => combo.id === createComboId(store.combos))).toBe(false)
  })

  it('改名/编辑成员/删除不可变更新；非法操作保留原存储与原对象', () => {
    const base = combos().store
    const second = createCombo(base, '第二次', ['c'], CATALOG, 'c2')
    if (!second.ok) throw new Error(second.message)
    const two = second.value.store
    const renamed = renameCombo(two, 'c1', '  上线前  ')
    expect(renamed.ok && renamed.value.combo.name).toBe('上线前')
    expect(renamed.ok && renamed.value.store.combos[0]).not.toBe(two.combos[0])
    expect(two.combos[0]?.name).toBe('发布前检查')
    expect(renameCombo(two, 'c1', '第二次')).toMatchObject({ ok: false, code: 'name-duplicate' })
    expect(renameCombo(two, 'c1', ' 第二次 ')).toMatchObject({ ok: false, code: 'name-duplicate' })
    expect(renameCombo(two, 'c1', '')).toMatchObject({ ok: false, code: 'name-empty' })
    expect(renameCombo(two, 'missing', '新')).toMatchObject({ ok: false, code: 'combo-not-found' })
    expect(renameCombo(two, 'c1', ' 上线前 ')).toMatchObject({ ok: true })
    const edited = setComboMembers(two, 'c1', ['c', 'a', 'c'], CATALOG)
    expect(edited.ok && edited.value.combo.skillIds).toEqual(['c', 'a'])
    expect(two.combos[0]?.skillIds).toEqual(['a', 'b'])
    expect(setComboMembers(two, 'c1', [], CATALOG)).toMatchObject({ ok: false, code: 'no-members' })
    expect(setComboMembers(two, 'c1', ['missing'], CATALOG)).toMatchObject({ ok: false, code: 'invalid-member' })
    expect(setComboMembers(two, 'missing', ['a'], CATALOG)).toMatchObject({ ok: false, code: 'combo-not-found' })
    const removed = deleteCombo(two, 'c1')
    expect(removed.ok && removed.value.removed.name).toBe('发布前检查')
    expect(removed.ok && removed.value.store.combos.map(combo => combo.id)).toEqual(['c2'])
    expect(two.combos).toHaveLength(2)
    expect(deleteCombo(two, 'c1')).toMatchObject({ ok: true })
    expect(two.combos).toHaveLength(2)
    expect(comboErrorMessage('no-members')).toContain('至少')
  })

  it('解析坏 JSON、错误版本、坏条目和未知成员时安全降级并报告问题', () => {
    expect(parseComboStore(null, CATALOG)).toEqual({ store: { version: 1, combos: [] }, issues: [] })
    for (const raw of ['{broken', '[]', '{"version":2,"combos":[]}', '{"version":1,"combos":{}}']) {
      const parsed = parseComboStore(raw, CATALOG)
      expect(parsed.store.combos).toEqual([])
      expect(parsed.issues).toHaveLength(1)
    }
    const raw = JSON.stringify({ version: 1, combos: [
      { id: 'ok', name: ' 保留 ', skillIds: ['b', 'gone', 'b', 'a'] },
      { id: 'bad', name: '', skillIds: ['a'] },
      { id: 'ok', name: '重复 id', skillIds: ['a'] },
      { id: 'x', name: '空壳', skillIds: ['gone'] },
      null,
      { id: 'wrong', name: '错误成员类型', skillIds: ['a', 3] },
    ] })
    const parsed = parseComboStore(raw, CATALOG)
    expect(parsed.store.combos).toEqual([
      { id: 'ok', name: '保留', skillIds: ['b', 'a'] },
      { id: 'x', name: '空壳', skillIds: [] },
      { id: 'wrong', name: '错误成员类型', skillIds: ['a'] },
    ])
    expect(parsed.issues.length).toBeGreaterThanOrEqual(4)
    const many = JSON.stringify({ version: 1, combos: Array.from({ length: MAX_COMBOS + 2 }, (_, i) => ({ id: 'id-' + i, name: '组合 ' + i, skillIds: ['a'] })) })
    const limited = parseComboStore(many, CATALOG)
    expect(limited.store.combos).toHaveLength(MAX_COMBOS)
    expect(limited.issues.join('')).toContain('超过')
    expect(serializeComboStore(parsed.store)).toContain('"version": 1')
  })

  it('本地存储读写可往返；缺失、拒绝访问和配额失败不会崩溃或回滚现有状态', () => {
    const storage = new MemoryStorage()
    expect(loadComboStore(storage, CATALOG)).toEqual({ store: { version: 1, combos: [] }, issues: [], writable: true })
    const value = withCombo()
    expect(saveComboStore(storage, value.store)).toEqual({ ok: true })
    expect(storage.getItem(COMBO_STORAGE_KEY)).toContain('发布前检查')
    expect(loadComboStore(storage, CATALOG).store).toEqual(value.store)
    expect(loadComboStore(null, CATALOG)).toMatchObject({ store: { combos: [] }, writable: false })
    expect(loadComboStore({ getItem() { throw new Error('blocked') }, setItem() { throw new Error('blocked') } }, CATALOG)).toMatchObject({ writable: false, issues: ['读取本地自定义组合失败，本次按空列表处理。'] })
    const readonly = saveComboStore({ getItem: () => null, setItem() { throw new Error('QuotaExceededError') } }, value.store)
    expect(readonly).toMatchObject({ ok: false, code: 'invalid-id' })
    expect(readonly.ok === false ? readonly.message : '').toContain('原内容未改变')
    expect(saveComboStore(null, value.store)).toMatchObject({ ok: false })
  })
})

function combos() {
  return withCombo()
}
