// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { PstackSkillsControl, type PstackInputActions, type PstackInputState } from '../src/client/PstackSkillsButton.tsx'
import { COMBO_STORAGE_KEY, parseComboStore, type SkillCombo } from '../src/shared/combos.ts'
import { PSTACK_EXTRA_STYLES } from '../src/client/styles-extra.ts'
import { FIXTURE_CATALOG } from './fixtures/catalog.ts'

vi.mock('../src/shared/catalog.ts', async () => ({ SKILL_CATALOG: (await import('./fixtures/catalog.ts')).FIXTURE_CATALOG }))
vi.mock('../src/shared/previews.ts', async () => ({
  SKILL_PREVIEW_MAX_CHARS: 700,
  SKILL_PREVIEWS: Object.fromEntries((await import('./fixtures/catalog.ts')).FIXTURE_CATALOG.map(entry => [entry.id, '正文摘录：' + entry.title])),
}))

const CATALOG_IDS = FIXTURE_CATALOG.map(entry => entry.id)
const EMPTY: PstackInputState = { draft: '', draftRev: 3, phase: 'plain' }
const RELEASE: SkillCombo = { id: 'c-release', name: '发布前检查', skillIds: ['guide', 'teach'] }
const ARCH: SkillCombo = { id: 'c-arch', name: '仅架构', skillIds: ['architect'] }

function actionsFor(draft = '', rev = 3, insertText?: ReturnType<typeof vi.fn<PstackInputActions['insertText']>>) {
  return {
    captureInsertion: vi.fn<PstackInputActions['captureInsertion']>(() => ({ start: draft.length, end: draft.length, draftRev: rev })),
    insertText: insertText ?? vi.fn<PstackInputActions['insertText']>(() => true),
  }
}

function renderControl(input: PstackInputState = EMPTY, actions = actionsFor(input.draft, input.draftRev), sessionId = 'test-session') {
  const view = (state: PstackInputState, sid = sessionId) => (
    <PstackSkillsControl sessionId={sid} useInput={selector => selector(state)} inputActions={actions} />
  )
  const result = render(view(input))
  return { ...result, actions, view }
}

function openMenu(): HTMLElement {
  fireEvent.click(screen.getByRole('button', { name: '技能' }))
  return screen.getByRole('dialog', { name: '选择 pstack 技能' })
}

function openCombos(): void {
  fireEvent.click(screen.getByRole('button', { name: '自定义组合' }))
}

function check(title: string): HTMLInputElement {
  return screen.getByRole<HTMLInputElement>('checkbox', { name: '选择「' + title + '」加入组合' })
}

function seed(combos: readonly SkillCombo[]): void {
  localStorage.setItem(COMBO_STORAGE_KEY, JSON.stringify({ version: 1, combos }))
}

function stored(): ReturnType<typeof parseComboStore>['store'] {
  return parseComboStore(localStorage.getItem(COMBO_STORAGE_KEY), CATALOG_IDS).store
}

function preview(): HTMLElement | null {
  return screen.queryByLabelText('技能正文预览')
}

function hasNotice(text: string): boolean {
  return screen.queryAllByText(text).some(element => element.closest('.pstack-notice') !== null)
}

const sleep = (milliseconds: number): Promise<void> => new Promise(resolve => setTimeout(resolve, milliseconds))
const rect = (left: number, top: number, width = 76, height = 32): DOMRect => ({
  left, top, right: left + width, bottom: top + height, width, height, x: left, y: top, toJSON: () => ({}),
})

beforeEach(() => {
  localStorage.clear()
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(rect(140, 800))
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: 1440 })
  Object.defineProperty(window, 'innerHeight', { configurable: true, writable: true, value: 900 })
  Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.restoreAllMocks()
})

describe('勾选与组合 CRUD 的界面行为', () => {
  it('勾选只改选择集不插入；从空列表新建组合、规范化名称、保存并重新打开后仍在', () => {
    const view = renderControl()
    openMenu()
    expect(check('使用向导').checked).toBe(false)
    expect(check('使用向导').tabIndex).toBe(0)
    expect(check('真正理解它').tabIndex).toBe(-1)
    fireEvent.click(check('使用向导'))
    fireEvent.click(check('真正理解它'))
    expect(check('使用向导').checked).toBe(true)
    expect(check('真正理解它').checked).toBe(true)
    expect(view.actions.insertText).not.toHaveBeenCalled()
    expect(view.actions.captureInsertion).not.toHaveBeenCalled()
    expect(screen.getByRole('group', { name: '已勾选的技能' }).textContent).toContain('已勾选 2 个技能')
    expect(localStorage.getItem(COMBO_STORAGE_KEY)).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: '加入组合' }))
    const editor = screen.getByRole('group', { name: '新建自定义组合' })
    expect(within(editor).getByText('新建组合')).toBeTruthy()
    const name = screen.getByRole<HTMLInputElement>('textbox', { name: '组合名称' })
    expect(document.activeElement).toBe(name)
    expect(name.readOnly).toBe(false)
    expect(name.value).toBe('')
    expect(check('使用向导').checked).toBe(true)
    expect(check('真正理解它').checked).toBe(true)
    expect(check('架构设计').checked).toBe(false)
    expect(screen.getByText('已选 2 个成员')).toBeTruthy()
    // 编辑草稿只改成员集合，不能误插入。
    fireEvent.click(check('架构设计'))
    expect(check('架构设计').checked).toBe(true)
    expect(screen.getByText('已选 3 个成员')).toBeTruthy()
    fireEvent.click(check('架构设计'))
    expect(screen.getByText('已选 2 个成员')).toBeTruthy()
    expect(view.actions.insertText).not.toHaveBeenCalled()

    fireEvent.change(name, { target: { value: '  发布前   检查  ' } })
    fireEvent.click(screen.getByRole('button', { name: '保存组合' }))
    expect(screen.getByRole('dialog').getAttribute('data-view')).toBe('combos')
    expect(hasNotice('已创建组合「发布前 检查」。')).toBe(true)
    const saved = stored()
    expect(saved.combos).toHaveLength(1)
    const created = saved.combos[0]
    if (created === undefined) throw new Error('missing created combo')
    expect(created.name).toBe('发布前 检查')
    expect(created.skillIds).toEqual(['guide', 'teach'])
    expect(created.id).toMatch(/^combo-/u)
    expect(localStorage.getItem(COMBO_STORAGE_KEY)).toContain('发布前 检查')
    const option = screen.getByRole('option', { name: /发布前 检查/u })
    expect(option.textContent).toContain('2 个技能：使用向导、真正理解它')
    expect(document.activeElement).toBe(option)
    expect(screen.queryByRole('group', { name: '已勾选的技能' })).toBeNull()
    expect(view.actions.insertText).not.toHaveBeenCalled()

    view.unmount()
    renderControl()
    openMenu()
    openCombos()
    expect(screen.getByRole('option', { name: /发布前 检查/u })).toBeTruthy()
    expect(screen.getByText('1 个自定义组合')).toBeTruthy()
  })

  it('关菜单再开保留勾选，清空只清选择，换会话关闭菜单并丢弃勾选；始终不改草稿', () => {
    const actions = actionsFor()
    const { rerender } = render(<PstackSkillsControl sessionId="session-a" useInput={selector => selector(EMPTY)} inputActions={actions} />)
    openMenu()
    fireEvent.click(check('使用向导'))
    fireEvent.click(check('真正理解它'))
    fireEvent.keyDown(screen.getByRole('combobox', { name: '搜索技能' }), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    openMenu()
    expect(check('使用向导').checked).toBe(true)
    expect(check('真正理解它').checked).toBe(true)
    expect(screen.getByRole('group', { name: '已勾选的技能' }).textContent).toContain('已勾选 2 个技能')
    fireEvent.click(screen.getByRole('button', { name: '清空勾选' }))
    expect(check('使用向导').checked).toBe(false)
    expect(check('真正理解它').checked).toBe(false)
    expect(screen.queryByRole('group', { name: '已勾选的技能' })).toBeNull()
    fireEvent.click(check('使用向导'))
    expect(check('使用向导').checked).toBe(true)
    rerender(<PstackSkillsControl sessionId="session-b" useInput={selector => selector(EMPTY)} inputActions={actions} />)
    expect(screen.queryByRole('dialog')).toBeNull()
    openMenu()
    expect(check('使用向导').checked).toBe(false)
    expect(screen.queryByRole('group', { name: '已勾选的技能' })).toBeNull()
    expect(actions.insertText).not.toHaveBeenCalled()
    expect(actions.captureInsertion).not.toHaveBeenCalled()
  })

  it('加入已有组合按并集去重、报告实际新增数，全部已在时保留菜单与勾选', () => {
    seed([RELEASE, ARCH])
    renderControl()
    openMenu()
    openCombos()
    fireEvent.click(screen.getByRole('button', { name: '全部' }))
    fireEvent.click(check('使用向导'))
    fireEvent.click(check('审查代码'))
    fireEvent.click(screen.getByRole('button', { name: '加入组合' }))
    const picker = screen.getByRole('group', { name: '选择要加入的自定义组合' })
    expect(within(picker).getByText('把 2 个技能加入…')).toBeTruthy()
    expect(within(picker).getByRole('button', { name: '加入「发布前检查」' }).textContent).toContain('2 个')
    fireEvent.click(within(picker).getByRole('button', { name: '加入「发布前检查」' }))
    expect(hasNotice('已将 1 个技能加入「发布前检查」。')).toBe(true)
    expect(stored().combos.find(combo => combo.id === 'c-release')?.skillIds).toEqual(['guide', 'teach', 'review-code'])
    expect(stored().combos.find(combo => combo.id === 'c-arch')?.skillIds).toEqual(['architect'])
    expect(screen.queryByRole('group', { name: '选择要加入的自定义组合' })).toBeNull()
    expect(screen.queryByRole('group', { name: '已勾选的技能' })).toBeNull()
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(screen.queryByRole('group', { name: '选择要加入的自定义组合' })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: '全部' }))
    expect(check('使用向导').checked).toBe(false)
    fireEvent.click(check('架构设计'))
    expect(check('架构设计').checked).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: '加入组合' }))
    fireEvent.click(screen.getByRole('button', { name: '加入「仅架构」' }))
    expect(hasNotice('勾选的技能已经都在「仅架构」里了。')).toBe(true)
    expect(stored().combos.find(combo => combo.id === 'c-arch')?.skillIds).toEqual(['architect'])
    expect(screen.getByRole('group', { name: '已勾选的技能' }).textContent).toContain('已勾选 1 个技能')
    expect(screen.queryByRole('group', { name: '选择要加入的自定义组合' })).toBeNull()
    expect(screen.getByRole('dialog')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: '清空勾选' }))
    fireEvent.click(check('真正理解它'))
    fireEvent.click(screen.getByRole('button', { name: '加入组合' }))
    fireEvent.click(screen.getByRole('button', { name: '新建组合…' }))
    const editor = screen.getByRole('group', { name: '新建自定义组合' })
    expect(within(editor).getByRole('textbox', { name: '组合名称' })).toBeTruthy()
    expect(check('真正理解它').checked).toBe(true)
    expect(check('使用向导').checked).toBe(false)
  })

  it('改名经校验与持久化；空名校验失败保留输入，Esc 只取消重命名不关闭整个菜单', () => {
    seed([RELEASE, ARCH])
    renderControl()
    openMenu()
    openCombos()
    fireEvent.click(screen.getByRole('button', { name: '改名「发布前检查」' }))
    const input = screen.getByRole<HTMLInputElement>('textbox', { name: '新的组合名称' })
    expect(document.activeElement).toBe(input)
    expect(input.value).toBe('发布前检查')
    fireEvent.change(input, { target: { value: '  仅发布  ' } })
    fireEvent.click(screen.getByRole('button', { name: '保存名称' }))
    expect(hasNotice('已将组合改名为「仅发布」。')).toBe(true)
    expect(stored().combos.find(combo => combo.id === 'c-release')?.name).toBe('仅发布')
    expect(stored().combos.find(combo => combo.id === 'c-arch')?.name).toBe('仅架构')
    expect(screen.getByRole('button', { name: '改名「仅发布」' })).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByRole('option', { name: /仅发布/u }))

    fireEvent.click(screen.getByRole('button', { name: '改名「仅发布」' }))
    let edit = screen.getByRole<HTMLInputElement>('textbox', { name: '新的组合名称' })
    fireEvent.change(edit, { target: { value: '   ' } })
    fireEvent.keyDown(edit, { key: 'Enter' })
    expect(screen.getByRole('alert').textContent).toContain('组合名称不能为空')
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: '新的组合名称' }).value).toBe('   ')
    expect(stored().combos.find(combo => combo.id === 'c-release')?.name).toBe('仅发布')

    fireEvent.change(screen.getByRole('textbox', { name: '新的组合名称' }), { target: { value: '仅架构' } })
    fireEvent.click(screen.getByRole('button', { name: '保存名称' }))
    expect(screen.getByRole('alert').textContent).toContain('已经有同名组合')
    expect(stored().combos.map(combo => combo.name)).toEqual(['仅发布', '仅架构'])

    edit = screen.getByRole<HTMLInputElement>('textbox', { name: '新的组合名称' })
    fireEvent.change(edit, { target: { value: '不会保存的名字' } })
    fireEvent.keyDown(edit, { key: 'Escape' })
    expect(screen.queryByRole('textbox', { name: '新的组合名称' })).toBeNull()
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(screen.getByRole('button', { name: '改名「仅发布」' })).toBeTruthy()
    expect(stored().combos.find(combo => combo.id === 'c-release')?.name).toBe('仅发布')
  })

  it('编辑成员先改草稿，名称只读；保存写回实际集合，取消不持久化', () => {
    seed([RELEASE, ARCH])
    const view = renderControl()
    openMenu()
    openCombos()
    fireEvent.click(screen.getByRole('button', { name: '编辑成员「发布前检查」' }))
    expect(screen.getByRole('group', { name: '编辑组合成员' })).toBeTruthy()
    expect(screen.getByText('编辑成员')).toBeTruthy()
    const name = screen.getByRole<HTMLInputElement>('textbox', { name: '组合名称' })
    expect(name.value).toBe('发布前检查')
    expect(name.readOnly).toBe(true)
    expect(check('使用向导').checked).toBe(true)
    expect(check('真正理解它').checked).toBe(true)
    expect(check('架构设计').checked).toBe(false)
    expect(screen.getByText('已选 2 个成员')).toBeTruthy()
    fireEvent.click(check('真正理解它'))
    expect(check('真正理解它').checked).toBe(false)
    expect(screen.getByText('已选 1 个成员')).toBeTruthy()
    fireEvent.click(screen.getByRole('option', { name: /架构设计/u }))
    expect(check('架构设计').checked).toBe(true)
    expect(screen.getByText('已选 2 个成员')).toBeTruthy()
    expect(view.actions.insertText).not.toHaveBeenCalled()
    expect(view.actions.captureInsertion).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: '保存成员' }))
    expect(hasNotice('已保存组合「发布前检查」的成员。')).toBe(true)
    expect(stored().combos.find(combo => combo.id === 'c-release')?.skillIds).toEqual(['guide', 'architect'])
    expect(stored().combos.find(combo => combo.id === 'c-release')?.name).toBe('发布前检查')
    expect(screen.getByRole('option', { name: /发布前检查/u }).textContent).toContain('2 个技能：使用向导、架构设计')
    expect(screen.getByRole('dialog').getAttribute('data-view')).toBe('combos')

    fireEvent.click(screen.getByRole('button', { name: '编辑成员「发布前检查」' }))
    fireEvent.click(check('使用向导'))
    fireEvent.click(check('先写测试'))
    fireEvent.click(screen.getByRole('button', { name: '取消' }))
    expect(screen.getByRole('dialog').getAttribute('data-view')).toBe('combos')
    expect(screen.queryByRole('group', { name: '编辑组合成员' })).toBeNull()
    expect(stored().combos.find(combo => combo.id === 'c-release')?.skillIds).toEqual(['guide', 'architect'])
    expect(view.actions.insertText).not.toHaveBeenCalled()
  })

  it('删除需要行内二次确认；取消不动数据，确认只删目标组合且不改草稿', () => {
    seed([RELEASE, ARCH])
    const view = renderControl()
    openMenu()
    openCombos()
    fireEvent.click(screen.getByRole('button', { name: '删除「发布前检查」' }))
    let confirm = screen.getByRole('group', { name: '确认删除「发布前检查」' })
    expect(confirm.textContent).toContain('删除「发布前检查」？输入框已插入的引用不会改。')
    expect(stored().combos).toHaveLength(2)
    fireEvent.click(within(confirm).getByRole('button', { name: '取消' }))
    expect(screen.queryByRole('group', { name: '确认删除「发布前检查」' })).toBeNull()
    expect(stored().combos.map(combo => combo.id)).toEqual(['c-release', 'c-arch'])

    fireEvent.click(screen.getByRole('button', { name: '删除「发布前检查」' }))
    confirm = screen.getByRole('group', { name: '确认删除「发布前检查」' })
    fireEvent.click(within(confirm).getByRole('button', { name: '确认删除' }))
    expect(screen.queryByRole('group', { name: '确认删除「发布前检查」' })).toBeNull()
    expect(hasNotice('已删除组合「发布前检查」，输入框里已有的引用不会被改动。')).toBe(true)
    expect(stored().combos.map(combo => combo.id)).toEqual(['c-arch'])
    expect(screen.queryByRole('button', { name: '改名「发布前检查」' })).toBeNull()
    expect(screen.getByRole('option', { name: /仅架构/u })).toBeTruthy()
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(view.actions.insertText).not.toHaveBeenCalled()
    expect(view.actions.captureInsertion).not.toHaveBeenCalled()
  })
})

describe('组合批量插入', () => {
  it('空草稿点组合只调用一次 insertText，按成员顺序插两个引用、关闭并报告结果', async () => {
    seed([RELEASE])
    const actions = actionsFor('')
    renderControl(EMPTY, actions)
    openMenu()
    openCombos()
    fireEvent.click(screen.getByRole('option', { name: /发布前检查/u }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(actions.insertText).toHaveBeenCalledTimes(1)
    expect(actions.insertText.mock.calls[0]?.[0]).toBe('/pstack-guide /pstack-teach ')
    expect(actions.insertText.mock.calls[0]?.[1]).toEqual({ start: 0, end: 0, draftRev: 3 })
    expect(actions.captureInsertion).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('status', { hidden: true }).textContent).toContain('已插入组合「发布前检查」：2 个技能')
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '技能' }))
  })

  it('已有引用时跳过已插入成员，在光标处一次插入其余成员并报告跳过数', async () => {
    seed([RELEASE])
    const draft = '/pstack-teach 请审查'
    const actions = actionsFor(draft, 7)
    renderControl({ draft, draftRev: 7, phase: 'plain' }, actions)
    openMenu()
    expect(screen.getByText('草稿已引用 1 个技能')).toBeTruthy()
    openCombos()
    fireEvent.click(screen.getByRole('option', { name: /发布前检查/u }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(actions.insertText).toHaveBeenCalledTimes(1)
    expect(actions.insertText.mock.calls[0]?.[0]).toBe(' /pstack-guide ')
    expect(actions.insertText.mock.calls[0]?.[1]).toEqual({ start: draft.length, end: draft.length, draftRev: 7 })
    expect(actions.captureInsertion).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('status', { hidden: true }).textContent).toContain('已插入组合「发布前检查」：1 个技能，已跳过 1 个已引用技能')
  })

  it('全部已引用或空组合不发插入动作、不关菜单，并说明原因', async () => {
    const draft = '/pstack-guide /pstack-teach 已有任务'
    const actions = actionsFor(draft, 9)
    const view = renderControl({ draft, draftRev: 9, phase: 'plain' }, actions)
    seed([RELEASE, { id: 'c-empty', name: '空组合', skillIds: [] }])
    view.unmount()
    renderControl({ draft, draftRev: 9, phase: 'plain' }, actions)
    openMenu()
    openCombos()
    fireEvent.click(screen.getByRole('option', { name: /发布前检查/u }))
    await waitFor(() => expect(hasNotice('组合「发布前检查」里的技能都已经在输入框里了，不用重复选择。')).toBe(true))
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(screen.getByRole('status', { hidden: true }).textContent).toContain('都已')
    expect(actions.insertText).not.toHaveBeenCalled()
    expect(actions.captureInsertion).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('option', { name: /空组合/u }))
    await waitFor(() => expect(hasNotice('组合「空组合」里还没有可用的技能，请先编辑成员或删除它。')).toBe(true))
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(actions.insertText).not.toHaveBeenCalled()
    expect(actions.captureInsertion).toHaveBeenCalledTimes(2)
    expect(draft).toBe('/pstack-guide /pstack-teach 已有任务')
  })

  it('第一次失败只重试一次，第二次成功后关闭并只报告一次成功', async () => {
    seed([RELEASE])
    const insertText = vi.fn<PstackInputActions['insertText']>(() => false)
    insertText.mockReturnValueOnce(false).mockReturnValueOnce(true)
    const actions = actionsFor('', 3, insertText)
    renderControl(EMPTY, actions)
    openMenu()
    openCombos()
    fireEvent.click(screen.getByRole('option', { name: /发布前检查/u }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(insertText).toHaveBeenCalledTimes(2)
    expect(actions.captureInsertion).toHaveBeenCalledTimes(2)
    expect(insertText.mock.calls[0]?.[0]).toBe('/pstack-guide /pstack-teach ')
    expect(insertText.mock.calls[1]?.[0]).toBe('/pstack-guide /pstack-teach ')
    expect(screen.getByRole('status', { hidden: true }).textContent).toContain('已插入组合「发布前检查」：2 个技能')
  })

  it('两次都失败时报警并保留组合视图与草稿；动作抛错也按同一失败路径处理', async () => {
    seed([RELEASE])
    const insertText = vi.fn<PstackInputActions['insertText']>(() => false)
    const actions = actionsFor('原始草稿', 5, insertText)
    const first = renderControl({ draft: '原始草稿', draftRev: 5, phase: 'plain' }, actions)
    openMenu()
    openCombos()
    fireEvent.click(screen.getByRole('option', { name: /发布前检查/u }))
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('没能插入这个组合'))
    expect(insertText).toHaveBeenCalledTimes(2)
    expect(actions.captureInsertion).toHaveBeenCalledTimes(2)
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(screen.getByRole('dialog').getAttribute('data-view')).toBe('combos')
    expect(screen.getByRole('option', { name: /发布前检查/u })).toBeTruthy()
    first.unmount()

    const throwing = actionsFor('原始草稿', 5)
    throwing.captureInsertion.mockImplementation(() => { throw new Error('editor gone') })
    renderControl({ draft: '原始草稿', draftRev: 5, phase: 'plain' }, throwing)
    openMenu()
    openCombos()
    fireEvent.click(screen.getByRole('option', { name: /发布前检查/u }))
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('没能插入这个组合'))
    expect(throwing.captureInsertion).toHaveBeenCalledTimes(2)
    expect(throwing.insertText).not.toHaveBeenCalled()
    expect(screen.getByRole('option', { name: /发布前检查/u })).toBeTruthy()
  })
})

describe('正文悬停预览与键盘可达性', () => {
  it('鼠标停顿 180ms 后才显示摘录；快速移动重置计时，指针停在预览不丢失', async () => {
    const { actions } = renderControl()
    openMenu()
    expect(preview()).toBeNull()
    const guideRow = screen.getByRole('option', { name: /使用向导/u })
    const archRow = screen.getByRole('option', { name: /架构设计/u })
    fireEvent.mouseMove(guideRow)
    await act(async () => { await sleep(70) })
    expect(preview()).toBeNull()
    fireEvent.mouseMove(archRow)
    await act(async () => { await sleep(110) })
    expect(preview()).toBeNull()
    await waitFor(() => expect(preview()).not.toBeNull(), { timeout: 700 })
    let pane = preview()
    if (pane === null) throw new Error('preview missing')
    expect(pane.tagName).toBe('ASIDE')
    expect(pane.getAttribute('data-preview-id')).toBe('architect')
    expect(pane.textContent).toContain('正文预览 · 节选')
    expect(pane.textContent).toContain('架构设计')
    expect(pane.textContent).toContain('正文摘录：架构设计')
    expect(pane.textContent).not.toContain('正文摘录：使用向导')
    expect(actions.insertText).not.toHaveBeenCalled()
    expect(actions.captureInsertion).not.toHaveBeenCalled()
    // 指针进入预览区域时不会触发 row 的 handler，正文保持可见。
    fireEvent.mouseMove(pane)
    await act(async () => { await sleep(200) })
    expect(preview()?.getAttribute('data-preview-id')).toBe('architect')
  })

  it('查询变化清除预览；键盘选择立即显示；Esc 关闭后重开不残留', () => {
    renderControl()
    openMenu()
    const search = screen.getByRole('combobox', { name: '搜索技能' })
    fireEvent.mouseMove(screen.getByRole('option', { name: /使用向导/u }))
    fireEvent.change(search, { target: { value: '教学' } })
    expect(preview()).toBeNull()
    fireEvent.change(search, { target: { value: '' } })
    expect(preview()).toBeNull()
    fireEvent.keyDown(search, { key: 'ArrowUp' })
    let pane = preview()
    if (pane === null) throw new Error('keyboard preview missing')
    expect(pane.getAttribute('data-preview-id')).toBe('principle-tests')
    expect(pane.textContent).toContain('正文摘录：先写测试')
    expect(screen.getByRole('option', { name: /先写测试/u }).getAttribute('data-active')).toBe('true')
    fireEvent.keyDown(search, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(preview()).toBeNull()
    openMenu()
    expect(preview()).toBeNull()
  })

  it('组合视图不显示正文预览；新建组合勾选成员时仍能预览，且勾选不插入', async () => {
    seed([RELEASE])
    const first = renderControl()
    openMenu()
    openCombos()
    fireEvent.mouseMove(screen.getByRole('option', { name: /发布前检查/u }))
    await act(async () => { await sleep(220) })
    expect(preview()).toBeNull()
    first.unmount()
    cleanup()
    localStorage.clear()

    const actions = actionsFor()
    renderControl(EMPTY, actions)
    openMenu()
    openCombos()
    expect(screen.getByText('还没有自定义组合')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '新建组合' }))
    expect(screen.getByRole('group', { name: '新建自定义组合' })).toBeTruthy()
    expect(preview()).toBeNull()
    fireEvent.mouseMove(screen.getByRole('option', { name: /使用向导/u }))
    await waitFor(() => expect(preview()?.getAttribute('data-preview-id')).toBe('guide'), { timeout: 700 })
    expect(preview()?.textContent).toContain('正文摘录：使用向导')
    fireEvent.click(check('使用向导'))
    expect(check('使用向导').checked).toBe(true)
    expect(preview()?.getAttribute('data-preview-id')).toBe('guide')
    expect(actions.insertText).not.toHaveBeenCalled()
  })

  it('复选框 roving tabindex：方向键/Home/End 移动真实焦点并立即更新预览', () => {
    renderControl()
    openMenu()
    const guide = check('使用向导')
    expect(guide.tabIndex).toBe(0)
    expect(check('外部提醒').tabIndex).toBe(-1)
    guide.focus()
    expect(document.activeElement).toBe(guide)
    fireEvent.keyDown(guide, { key: 'ArrowDown' })
    const service = check('外部提醒')
    expect(document.activeElement).toBe(service)
    expect(service.tabIndex).toBe(0)
    expect(guide.tabIndex).toBe(-1)
    expect(preview()?.getAttribute('data-preview-id')).toBe('outside-service')
    expect(preview()?.textContent).toContain('需外部工具：外部服务与账号')
    fireEvent.keyDown(service, { key: 'End' })
    const last = check('先写测试')
    expect(document.activeElement).toBe(last)
    expect(preview()?.getAttribute('data-preview-id')).toBe('principle-tests')
    fireEvent.keyDown(last, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(guide)
    expect(preview()?.getAttribute('data-preview-id')).toBe('guide')
    fireEvent.keyDown(guide, { key: 'ArrowUp' })
    expect(document.activeElement).toBe(last)
    expect(preview()?.getAttribute('data-preview-id')).toBe('principle-tests')
    fireEvent.keyDown(last, { key: 'Home' })
    expect(document.activeElement).toBe(guide)
    expect(preview()?.getAttribute('data-preview-id')).toBe('guide')
  })
})

describe('本地存储降级', () => {
  it('坏 JSON 降级为空列表并说明原因，仍能打开空组合视图', () => {
    localStorage.setItem(COMBO_STORAGE_KEY, '{broken json')
    const actions = actionsFor()
    renderControl(EMPTY, actions)
    openMenu()
    expect(screen.getByText('本地自定义组合数据不是有效 JSON，本次按空列表处理。')).toBeTruthy()
    expect(screen.getByRole('button', { name: '自定义组合' }).textContent).toContain('0')
    openCombos()
    expect(screen.getByText('还没有自定义组合')).toBeTruthy()
    expect(localStorage.getItem(COMBO_STORAGE_KEY)).toBe('{broken json')
    expect(actions.insertText).not.toHaveBeenCalled()
    expect(actions.captureInsertion).not.toHaveBeenCalled()
  })

  it('保存被配额拒绝时报警并保留编辑器与成员选择，不改本地数据；恢复后可重试成功', () => {
    const actions = actionsFor()
    renderControl(EMPTY, actions)
    openMenu()
    fireEvent.click(check('使用向导'))
    fireEvent.click(screen.getByRole('button', { name: '加入组合' }))
    const name = screen.getByRole<HTMLInputElement>('textbox', { name: '组合名称' })
    fireEvent.change(name, { target: { value: '配额测试' } })
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('QuotaExceededError') })
    fireEvent.click(screen.getByRole('button', { name: '保存组合' }))
    expect(screen.getByRole('alert').textContent).toContain('保存自定义组合失败：本地存储不可写或空间不足，原内容未改变。')
    expect(screen.getByRole('group', { name: '新建自定义组合' })).toBeTruthy()
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: '组合名称' }).value).toBe('配额测试')
    expect(check('使用向导').checked).toBe(true)
    expect(screen.queryByRole('group', { name: '已勾选的技能' })).toBeNull()
    expect(localStorage.getItem(COMBO_STORAGE_KEY)).toBeNull()
    expect(setItem).toHaveBeenCalled()
    expect(actions.insertText).not.toHaveBeenCalled()

    setItem.mockRestore()
    fireEvent.click(screen.getByRole('button', { name: '保存组合' }))
    expect(screen.getByRole('dialog').getAttribute('data-view')).toBe('combos')
    expect(stored().combos).toHaveLength(1)
    expect(stored().combos[0]?.name).toBe('配额测试')
    expect(stored().combos[0]?.skillIds).toEqual(['guide'])
    expect(actions.insertText).not.toHaveBeenCalled()
  })
})

describe('主题对比度回归', () => {
  it('主按钮跟随主题的相反底色，不依赖 DSH 未定义的 label-on-brand；危险按钮混入主题主文字色', () => {
    const primary = /\.pstack-primary-button\s*\{[^}]*\}/.exec(PSTACK_EXTRA_STYLES)?.[0] ?? ''
    expect(primary).toContain('color: var(--dsw-alias-label-on-brand, var(--dsw-alias-bg-base, #ffffff))')
    const dangerRules = [...PSTACK_EXTRA_STYLES.matchAll(/\.pstack-danger-button\s*\{([^}]*)\}/g)].map(match => match[1] ?? '')
    const danger = dangerRules.find(rule => rule.includes('background: color-mix')) ?? ''
    expect(danger).toContain('color: color-mix(in srgb, var(--dsw-alias-state-error-primary, #d14343) 65%, var(--dsw-alias-label-primary, #1f2328))')
  })
})
