// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Profiler } from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { PstackSkillsControl, type PstackInputActions, type PstackInputState } from '../src/client/PstackSkillsButton.tsx'
import { ensureStyles, STYLE_ID } from '../src/client/styles.ts'

const baseInput: PstackInputState = { draft: '', draftRev: 3, phase: 'plain' }

function makeActions(overrides: Partial<PstackInputActions> = {}) {
  const actions = {
    captureInsertion: vi.fn<PstackInputActions['captureInsertion']>(() => ({ start: baseInput.draft.length, end: baseInput.draft.length, draftRev: 3 })),
    insertText: vi.fn<PstackInputActions['insertText']>(() => true),
  }
  return Object.assign(actions, overrides) as typeof actions
}

function renderControl(input: PstackInputState = baseInput, actions = makeActions()) {
  const view = (state: PstackInputState, acts = actions) => (
    <PstackSkillsControl
      sessionId="test-session"
      useInput={selector => selector(state)}
      inputActions={acts}
    />
  )
  const result = render(view(input))
  return { ...result, actions, rerenderWith: (state: PstackInputState, acts = actions) => result.rerender(view(state, acts)) }
}

function openMenu(): HTMLElement {
  fireEvent.click(screen.getByRole('button', { name: '技能' }))
  return screen.getByRole('dialog', { name: '选择 pstack 技能' })
}

const rect = (left: number, top: number, width = 76, height = 32): DOMRect => ({
  left, top, right: left + width, bottom: top + height, width, height, x: left, y: top, toJSON: () => ({}),
}) as DOMRect

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(rect(140, 800))
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: 1440 })
  Object.defineProperty(window, 'innerHeight', { configurable: true, writable: true, value: 900 })
  // jsdom 没有布局引擎；scrollIntoView 只需要存在即可。
  Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('输入栏技能按钮与中文菜单', () => {
  it('默认只显示紧凑的“技能”按钮，不显示菜单、不读正文', () => {
    const { actions } = renderControl()
    const trigger = screen.getByRole('button', { name: '技能' })
    expect(trigger.getAttribute('title')).toBe('选择 pstack 技能')
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog')
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    expect(trigger.textContent).toContain('技能')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(actions.captureInsertion).not.toHaveBeenCalled()
    expect(actions.insertText).not.toHaveBeenCalled()
  })

  it('点击后打开带中文标题、搜索和分组菜单，搜索框自动聚焦', () => {
    renderControl()
    const dialog = openMenu()
    expect(dialog.getAttribute('style')).toContain('width: 392px')
    expect(screen.getByText('60 个可用技能')).toBeTruthy()
    const search = screen.getByRole('combobox', { name: '搜索技能' })
    expect(search.getAttribute('aria-controls')).toBeTruthy()
    expect(document.activeElement).toBe(search)
    const allOptions = screen.getAllByRole('option')
    expect(allOptions).toHaveLength(60)
    expect(allOptions.every(option => option.tagName === 'BUTTON' && option.getAttribute('tabindex') === '-1')).toBe(true)
    expect(screen.getByRole('group', { name: '开始与协作' })).toBeTruthy()
    expect(screen.getByRole('group', { name: '工作原则' })).toBeTruthy()
    const pressed = screen.getAllByRole('button', { name: '全部' }).find(button => button.getAttribute('aria-pressed') === 'true')
    expect(pressed).toBeTruthy()
    expect(screen.getByText(/↑/)).toBeTruthy()
    expect(screen.getByText(/Enter/)).toBeTruthy()
    expect(screen.getByText(/Esc/)).toBeTruthy()
  })

  it('中文搜索用 Enter 插入原生引用 token，并保持为空草稿所需空格', () => {
    const { actions } = renderControl()
    openMenu()
    const search = screen.getByRole('combobox', { name: '搜索技能' })
    fireEvent.change(search, { target: { value: '架构设计' } })
    const options = screen.getAllByRole('option')
    expect(options[0]?.textContent).toContain('architect')
    // 搜索后首选必须有 aria-activedescendant 指向，Enter 才可确定地加载。
    expect(search.getAttribute('aria-activedescendant')).toBe(options[0]?.id)
    expect(options[0]?.getAttribute('aria-selected')).toBe('true')
    fireEvent.keyDown(search, { key: 'Enter' })
    expect(actions.captureInsertion).toHaveBeenCalledTimes(1)
    expect(actions.insertText).toHaveBeenCalledTimes(1)
    expect(actions.insertText.mock.calls[0]?.[0]).toBe('/pstack-architect ')
    expect(actions.insertText.mock.calls[0]?.[1]).toEqual({ start: 0, end: 0, draftRev: 3 })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('status', { hidden: true }).textContent).toContain('已插入技能引用')
  })

  it('有已有草稿和光标时在光标处加空格，不改用 setDraft', () => {
    const actions = makeActions({
      captureInsertion: vi.fn(() => ({ start: 3, end: 3, draftRev: 5 })),
    })
    renderControl({ draft: '请帮我', draftRev: 5, phase: 'plain' }, actions)
    openMenu()
    fireEvent.click(screen.getByRole('option', { name: /真正理解它/ }))
    expect(actions.insertText).toHaveBeenCalledWith(' /pstack-teach ', { start: 3, end: 3, draftRev: 5 })
    expect('setDraft' in actions).toBe(false)
  })

  it('选择后把焦点还给输入框，光标落在引用末尾，可直接继续键入任务文本', () => {
    const actions = makeActions()
    const host = document.createElement('div')
    document.body.appendChild(host)
    const editor = document.createElement('div')
    editor.setAttribute('contenteditable', 'true')
    // jsdom 只把带 tabindex 的 contenteditable 当作可聚焦元素；真实浏览器原生可聚焦。
    editor.setAttribute('tabindex', '0')
    const paragraph = document.createElement('p')
    paragraph.textContent = '/pstack-teach '
    editor.appendChild(paragraph)
    try {
      render(<PstackSkillsControl sessionId="test-session" useInput={selector => selector(baseInput)} inputActions={actions} />, { container: host })
      // 输入栏与按钮同属一个输入卡；与真实 DOM 一样把编辑器放在触发按钮的祖先容器里。
      host.appendChild(editor)
      openMenu()
      fireEvent.click(screen.getByRole('option', { name: /真正理解它/ }))
      expect(actions.insertText).toHaveBeenCalled()
      expect(document.activeElement).toBe(editor)
      const selection = window.getSelection()
      expect(selection?.rangeCount).toBe(1)
      const range = selection?.getRangeAt(0)
      expect(range?.collapsed).toBe(true)
      expect(range?.endContainer).toBe(editor)
      expect(range?.endOffset).toBe(editor.childNodes.length)
    } finally {
      host.remove()
    }
  })

  it('重复选择只给中文提示，不重复插入并保留菜单', () => {
    const actions = makeActions()
    const { rerenderWith } = renderControl({ draft: '/pstack-teach 请解释', draftRev: 8, phase: 'plain' }, actions)
    const dialog = openMenu()
    expect(dialog.textContent).toContain('草稿已引用 1 个技能')
    const option = screen.getByRole('option', { name: /真正理解它/ })
    expect(option.textContent).toContain('已引用')
    fireEvent.click(option)
    expect(actions.insertText).not.toHaveBeenCalled()
    expect(screen.getByRole('status').textContent).toContain('已经在输入框里了')
    expect(screen.getByRole('dialog')).toBeTruthy()
    // 状态更新不会把已插入的引用或草稿弄丢。
    rerenderWith({ draft: '/pstack-teach 请解释', draftRev: 8, phase: 'plain' }, actions)
    expect(screen.getByRole('option', { name: /真正理解它/ }).textContent).toContain('已引用')
  })

  it('分组筛选、无结果中文空态与清除条件', () => {
    renderControl()
    openMenu()
    fireEvent.click(screen.getByRole('button', { name: '验证与维护' }))
    expect(screen.getAllByRole('option')).toHaveLength(5)
    expect(screen.getByRole('button', { name: '验证与维护' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getAllByRole('option').every(option => option.id.includes('pstack-opt'))).toBe(true)
    const search = screen.getByRole('combobox', { name: '搜索技能' })
    fireEvent.change(search, { target: { value: '绝对不存在的技能关键词' } })
    expect(screen.queryAllByRole('option')).toHaveLength(0)
    expect(screen.getByText('没有找到匹配的技能')).toBeTruthy()
    expect(screen.getByText('找到 0 个技能')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '清除搜索条件' }))
    expect((screen.getByRole('combobox', { name: '搜索技能' }) as HTMLInputElement).value).toBe('')
    expect(screen.getAllByRole('option')).toHaveLength(60)
    expect(document.activeElement).toBe(screen.getByRole('combobox', { name: '搜索技能' }))
  })

  it('键盘可移动、循环并回退，Esc 关闭后焦点回到按钮', () => {
    renderControl()
    const trigger = screen.getByRole('button', { name: '技能' })
    openMenu()
    const search = screen.getByRole('combobox', { name: '搜索技能' })
    const firstId = search.getAttribute('aria-activedescendant')
    expect(firstId).toBeTruthy()
    expect(screen.getAllByRole('option')[0]?.getAttribute('aria-selected')).toBe('true')
    fireEvent.keyDown(search, { key: 'ArrowDown' })
    const secondId = search.getAttribute('aria-activedescendant')
    expect(secondId).not.toBe(firstId)
    expect(screen.getAllByRole('option').filter(option => option.getAttribute('aria-selected') === 'true')).toHaveLength(1)
    fireEvent.keyDown(search, { key: 'End' })
    expect(search.getAttribute('aria-activedescendant')).toBe(screen.getAllByRole('option').at(-1)?.id)
    fireEvent.keyDown(search, { key: 'ArrowDown' })
    expect(search.getAttribute('aria-activedescendant')).toBe(firstId)
    fireEvent.keyDown(search, { key: 'ArrowUp' })
    expect(search.getAttribute('aria-activedescendant')).toBe(screen.getAllByRole('option').at(-1)?.id)
    fireEvent.keyDown(search, { key: 'Home' })
    expect(search.getAttribute('aria-activedescendant')).toBe(firstId)
    fireEvent.keyDown(search, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(trigger)
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
  })

  it('输入法组合期间的回车不误插入', () => {
    const { actions } = renderControl()
    openMenu()
    const search = screen.getByRole('combobox', { name: '搜索技能' })
    fireEvent.change(search, { target: { value: '讲解' } })
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    Object.defineProperty(event, 'isComposing', { value: true })
    search.dispatchEvent(event)
    expect(actions.insertText).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toBeTruthy()
  })

  it('首次插入失败只重试一次；重试成功正常关闭', async () => {
    const actions = makeActions({ insertText: vi.fn(() => false).mockReturnValueOnce(false).mockReturnValueOnce(true) })
    renderControl(baseInput, actions)
    openMenu()
    fireEvent.change(screen.getByRole('combobox', { name: '搜索技能' }), { target: { value: '架构设计' } })
    fireEvent.click(screen.getAllByRole('option')[0]!)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(actions.captureInsertion).toHaveBeenCalledTimes(2)
    expect(actions.insertText).toHaveBeenCalledTimes(2)
    expect(actions.insertText.mock.calls[0]?.[0]).toBe('/pstack-architect ')
  })

  it('两次都失败时给出中文错误并保留菜单和草稿，不谎报成功', async () => {
    const actions = makeActions({ insertText: vi.fn(() => false) })
    renderControl(baseInput, actions)
    openMenu()
    fireEvent.change(screen.getByRole('combobox', { name: '搜索技能' }), { target: { value: '架构设计' } })
    fireEvent.click(screen.getAllByRole('option')[0]!)
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('没能插入技能引用'))
    expect(actions.insertText).toHaveBeenCalledTimes(2)
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(screen.getByRole('combobox', { name: '搜索技能' })).toBeTruthy()
    expect((screen.getByRole('combobox', { name: '搜索技能' }) as HTMLInputElement).value).toBe('架构设计')
  })

  it('动作抛错也按失败处理，两次后中文报错', async () => {
    const actions = makeActions({
      captureInsertion: vi.fn(() => { throw new Error('editor gone') }),
    })
    renderControl(baseInput, actions)
    openMenu()
    fireEvent.click(screen.getByRole('option', { name: /真正理解它/ }))
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('没能插入技能引用'))
    expect(actions.captureInsertion).toHaveBeenCalledTimes(2)
    expect(actions.insertText).not.toHaveBeenCalled()
  })

  it('发送或提交阶段禁用；处理中打开着菜单时自动关闭', () => {
    const { actions, rerenderWith } = renderControl({ draft: '', draftRev: 3, phase: 'sending' })
    const trigger = screen.getByRole('button', { name: '技能' })
    expect((trigger as HTMLButtonElement).disabled).toBe(true)
    expect(trigger.getAttribute('title')).toBe('正在处理，完成后可选择技能')
    fireEvent.click(trigger)
    expect(screen.queryByRole('dialog')).toBeNull()
    rerenderWith({ draft: '', draftRev: 4, phase: 'plain' }, actions)
    expect((screen.getByRole('button', { name: '技能' }) as HTMLButtonElement).disabled).toBe(false)
    openMenu()
    rerenderWith({ draft: '', draftRev: 5, phase: 'adjudicating' }, actions)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect((screen.getByRole('button', { name: '技能' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('缺少输入服务时显示不可用，不打开菜单', () => {
    render(<PstackSkillsControl sessionId="test-session" />)
    const trigger = screen.getByRole('button', { name: '技能' })
    expect((trigger as HTMLButtonElement).disabled).toBe(true)
    expect(trigger.getAttribute('title')).toBe('当前没有可用的输入框')
  })

  it('浮层 portal 到 body，优先向上、窄屏夹紧，并在外部点击时关闭', () => {
    renderControl()
    const dialog = openMenu()
    expect(dialog.parentElement).toBe(document.body)
    expect(dialog.getAttribute('data-side')).toBe('above')
    expect(dialog.getAttribute('style')).toContain('bottom: 108px')
    expect(dialog.getAttribute('style')).toContain('left: 140px')
    expect(dialog.getAttribute('style')).toContain('max-height: 520px')
    fireEvent.pointerDown(document.body)
    expect(screen.queryByRole('dialog')).toBeNull()

    Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: 360 })
    Object.defineProperty(window, 'innerHeight', { configurable: true, writable: true, value: 800 })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(rect(330, 700))
    const narrow = openMenu()
    expect(narrow.getAttribute('style')).toContain('width: 344px')
    expect(narrow.getAttribute('style')).toContain('left: 8px')
  })

  it('给需要外部工具的条目显示红色提醒，名称和条件写清楚，普通条目不误标', () => {
    renderControl()
    openMenu()
    const rows = () => screen.getAllByRole('option')
    const rowById = (id: string) => rows().find(row => row.querySelector('.pstack-row-id')?.textContent === id)!
    const expected: Record<string, string> = {
      'teach': '图像生成（部分场景）',
      'ketchup-video': '视频渲染工具',
      'make-bot-ui': 'Grok Bot webhook 与 Tailscale',
      'create-formal-verification-skill': '项目对应的验证器（如 TLC、Lean 4、SMT）',
      'maintain-formal-verification-skill': '项目对应的验证器（如 TLC、Lean 4、SMT）',
      'statechart': 'TLC 或 Lean 4',
    }
    for (const [id, tools] of Object.entries(expected)) {
      expect(rowById(id).querySelector('.pstack-row-external')?.textContent, id).toBe('需外部工具：' + tools)
    }
    expect(rowById('make-bot-ui').querySelector('.pstack-row-note')?.textContent).toContain('update_state')
    for (const id of ['bro', 'architect', 'setup-pstack']) {
      expect(rowById(id).querySelector('.pstack-row-external'), id).toBeNull()
    }
    expect(rowById('statechart').querySelector('.pstack-row-note')).toBeNull()
    expect(rowById('setup-pstack').querySelector('.pstack-row-note')?.textContent).toContain('提示：')
    fireEvent.change(screen.getByRole('combobox', { name: '搜索技能' }), { target: { value: 'TLC' } })
    const hits = rows()
    expect(hits.map(row => row.querySelector('.pstack-row-id')?.textContent)).toEqual(expect.arrayContaining(['statechart', 'create-formal-verification-skill', 'maintain-formal-verification-skill']))
    expect(hits.every(row => row.querySelector('.pstack-row-external')?.textContent?.startsWith('需外部工具：'))).toBe(true)
  })

  it('输入订阅只返回草稿与阶段原始值，不把整个状态对象当选择结果', () => {
    const selectors: ((state: PstackInputState) => unknown)[] = []
    const state: PstackInputState = { draft: '已有草稿', draftRev: 7, phase: 'plain' }
    const actions = makeActions()
    const view = (value: PstackInputState) => (
      <PstackSkillsControl sessionId="test-session" useInput={selector => { selectors.push(selector); return selector(value) }} inputActions={actions} />
    )
    const { rerender } = render(view(state))
    expect(selectors).toHaveLength(2)
    const mountedSelectors = selectors.slice(0, 2)
    const values = mountedSelectors.map(selector => selector(state))
    expect(values.every(value => typeof value === 'string' || value === undefined)).toBe(true)
    expect(values.every(value => value !== state)).toBe(true)
    rerender(view({ ...state, draftRev: 8 }))
    expect(mountedSelectors.map(selector => selector({ ...state, draftRev: 8 }))).toEqual(values)
  })

  it('点击打开时定位与菜单在同一次提交里就位，不等待布局 effect 再挂载', () => {
    const menuVisibleAtCommit: boolean[] = []
    render(
      <Profiler id="pstack-open" onRender={() => { menuVisibleAtCommit.push(document.querySelector('.pstack-menu') !== null) }}>
        <PstackSkillsControl sessionId="test-session" useInput={selector => selector(baseInput)} inputActions={makeActions()} />
      </Profiler>,
    )
    menuVisibleAtCommit.length = 0
    fireEvent.click(screen.getByRole('button', { name: '技能' }))
    expect(screen.getByRole('dialog', { name: '选择 pstack 技能' })).toBeTruthy()
    expect(menuVisibleAtCommit.length).toBeGreaterThan(0)
    expect(menuVisibleAtCommit[0]).toBe(true)
  })

  it('鼠标移到行上只更新激活态，不强制滚动；键盘导航仍会把激活项滚入视野', () => {
    const scrollIntoView = Element.prototype.scrollIntoView as unknown as ReturnType<typeof vi.fn>
    renderControl()
    openMenu()
    const rows = screen.getAllByRole('option')
    expect(rows[0]?.getAttribute('data-active')).toBe('true')
    scrollIntoView.mockClear()
    fireEvent.mouseMove(rows[1]!)
    expect(rows[0]?.getAttribute('data-active')).toBe('false')
    expect(rows[1]?.getAttribute('data-active')).toBe('true')
    expect(scrollIntoView).not.toHaveBeenCalled()
    fireEvent.keyDown(screen.getByRole('combobox', { name: '搜索技能' }), { key: 'ArrowDown' })
    expect(scrollIntoView).toHaveBeenCalled()
  })

  it('样式只注入一次，全部走 DSH 变量并包含减少动效规则', () => {
    ensureStyles(document)
    ensureStyles(document)
    const styles = document.querySelectorAll('#' + STYLE_ID)
    expect(styles).toHaveLength(1)
    const text = styles[0]?.textContent ?? ''
    expect(text).toContain('--dsw-alias-bg-layer-2')
    expect(text).toContain('--dsw-alias-brand-primary')
    expect(text).toContain('--dsw-alias-label-secondary')
    expect(text).toContain('font-size: 11px')
    expect(text).toContain('@media (max-width: 480px)')
    expect(text).toContain('.pstack-menu .pstack-search input { font-size: 16px; }')
    expect(text).toContain('text-wrap: pretty')
    expect(text).toContain('word-break: auto-phrase')
    expect(text).toContain('@media (pointer: coarse)')
    expect(text).toContain('.pstack-touch-hint { display: inline; }')
    expect(text).toContain('prefers-reduced-motion')
    expect(text).toContain('.pstack-row-note')
    expect(text).toContain('.pstack-row-external')
    expect(text).toContain('color: #b42318')
    expect(text).toContain('[data-ds-dark-theme] .pstack-row-external { color: #ff9b94; }')
    expect(text).toMatch(/\.pstack-row-external \{[^}]*font-size: 11px;[^}]*line-height: 16px;[^}]*font-weight: 500;/s)
    expect(text.match(/\.pstack-row-external \{[^}]*\}/)?.[0]).not.toContain('var(')
    expect(text).not.toContain('@keyframes pstack-menu-in')
    expect(text).not.toContain('animation: pstack-menu-in')
    cleanup()
  })
})
