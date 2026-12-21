// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { PstackSkillsControl, type PstackInputActions, type PstackInputState } from '../src/client/PstackSkillsButton.tsx'

vi.mock('../src/shared/catalog.ts', async () => ({ SKILL_CATALOG: (await import('./fixtures/catalog.ts')).FIXTURE_CATALOG }))

const KEY = 'dsh-pstack:recent-skills:v1'
const baseInput: PstackInputState = { draft: '', draftRev: 3, phase: 'plain' }
function makeActions(overrides: Partial<PstackInputActions> = {}) {
  const actions = {
    captureInsertion: vi.fn<PstackInputActions['captureInsertion']>(() => ({ start: baseInput.draft.length, end: baseInput.draft.length, draftRev: 3 })),
    insertText: vi.fn<PstackInputActions['insertText']>(() => true),
  }
  return Object.assign(actions, overrides)
}
function renderControl(input: PstackInputState = baseInput, actions = makeActions()) {
  return render(<PstackSkillsControl sessionId="probe-session" useInput={selector => selector(input)} inputActions={actions} />)
}
function openMenu(): HTMLElement {
  if (!screen.queryByRole('dialog')) fireEvent.click(screen.getByRole('button', { name: '技能' }))
  return screen.getByRole('dialog', { name: '选择 pstack 技能' })
}
function rowIds(): string[] {
  return screen.queryAllByRole('option').map(row => row.querySelector('.pstack-row-id')?.textContent ?? '')
}
function option(id: string): HTMLElement {
  const row = screen.queryAllByRole('option').find(item => item.querySelector('.pstack-row-id')?.textContent === id)
  if (!row) throw new Error('未找到技能行：' + id)
  return row
}
function useAndUnmount(id: string): void {
  const actions = makeActions()
  renderControl(baseInput, actions)
  openMenu()
  fireEvent.click(option(id))
  expect(actions.insertText, id).toHaveBeenCalledTimes(1)
  cleanup()
}
beforeEach(() => {
  window.localStorage.clear()
  Element.prototype.scrollIntoView = vi.fn()
})
afterEach(() => { cleanup(); vi.restoreAllMocks() })

describe('T1 hidden probes', () => {
  it('[P1-record] 成功插入后在同一个组件重新打开即排在最前', () => {
    renderControl(); openMenu(); fireEvent.click(option('teach'))
    expect(screen.queryByRole('dialog')).toBeNull()
    openMenu()
    expect(rowIds()[0]).toBe('teach')
    expect(rowIds().filter(id => id === 'teach')).toHaveLength(1)
  })
  it('[P1-record] 插入失败不算使用，随后成功才记录', async () => {
    const failed = makeActions({ insertText: vi.fn(() => false) })
    renderControl(baseInput, failed); openMenu(); fireEvent.click(option('teach'))
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('没能插入'))
    expect(window.localStorage.getItem(KEY) ?? '').not.toContain('teach')
    cleanup()
    useAndUnmount('architect')
    renderControl(); openMenu()
    expect(rowIds()[0]).toBe('architect')
  })
  it('[P2-order] 多次成功使用按最近倒序排列', () => {
    useAndUnmount('teach'); useAndUnmount('architect'); useAndUnmount('review-code')
    renderControl(); openMenu()
    expect(rowIds().slice(0, 3)).toEqual(['review-code', 'architect', 'teach'])
  })
  it('[P2-order] 只保留五项且最近条目不在原分组重复出现', () => {
    for (const id of ['guide', 'outside-service', 'teach', 'architect', 'review-code', 'verify-regression']) useAndUnmount(id)
    renderControl(); openMenu()
    expect(rowIds().slice(0, 5)).toEqual(['verify-regression', 'review-code', 'architect', 'teach', 'outside-service'])
    expect(rowIds()).toHaveLength(8)
    expect(new Set(rowIds()).size).toBe(8)
    expect(rowIds().slice(5)).toEqual(['guide', 'verify-proof', 'principle-tests'])
  })
  it('[P3-durable] 卸载重挂仍保留最近顺序', () => {
    useAndUnmount('teach'); useAndUnmount('review-code')
    renderControl(); openMenu()
    expect(rowIds().slice(0, 2)).toEqual(['review-code', 'teach'])
  })
  it('[P3-durable] 损坏、非数组或读取抛错时退回原目录顺序且不崩', () => {
    for (const bad of ['{broken', JSON.stringify({ recent: ['teach'] }), JSON.stringify('teach'), '42']) {
      window.localStorage.setItem(KEY, bad)
      const view = renderControl(); openMenu()
      expect(rowIds()).toEqual(['guide', 'outside-service', 'teach', 'architect', 'review-code', 'verify-regression', 'verify-proof', 'principle-tests'])
      view.unmount()
    }
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('storage denied') })
    renderControl(); openMenu()
    expect(rowIds()[0]).toBe('guide')
    expect(rowIds()).toHaveLength(8)
  })
  it('[P4-filter] 搜索匹配的最近条目优先，其余保持原目录顺序', () => {
    useAndUnmount('verify-regression'); useAndUnmount('verify-proof')
    renderControl(); openMenu()
    fireEvent.change(screen.getByRole('combobox', { name: '搜索技能' }), { target: { value: '验证' } })
    expect(rowIds()).toEqual(['verify-proof', 'verify-regression'])
    fireEvent.change(screen.getByRole('combobox', { name: '搜索技能' }), { target: { value: '架构' } })
    expect(rowIds()).toEqual(['architect'])
  })
  it('[P4-filter] 分组筛选保持最近顺序并排除不匹配的最近条目', () => {
    useAndUnmount('verify-regression'); useAndUnmount('verify-proof'); useAndUnmount('teach')
    renderControl(); openMenu()
    fireEvent.click(screen.getByRole('button', { name: '验证与维护' }))
    expect(rowIds()).toEqual(['verify-proof', 'verify-regression'])
    fireEvent.click(screen.getByRole('button', { name: '全部' }))
    expect(rowIds().slice(0, 3)).toEqual(['teach', 'verify-proof', 'verify-regression'])
  })
  it('[P5-access] 最近使用分组有可访问名称，键盘 Enter 选择的是最近首项', () => {
    useAndUnmount('teach')
    const actions = makeActions()
    renderControl(baseInput, actions); openMenu()
    expect(screen.getByRole('group', { name: '最近使用' })).toBeTruthy()
    const search = screen.getByRole('combobox', { name: '搜索技能' })
    expect(search.getAttribute('aria-activedescendant')).toBe(option('teach').id)
    fireEvent.keyDown(search, { key: 'Enter' })
    expect(actions.insertText.mock.calls[0]?.[0]).toBe('/pstack-teach ')
    expect(actions.insertText).toHaveBeenCalledTimes(1)
  })
  it('[P5-access] 无历史时保持原目录顺序，搜索空态与 Esc 焦点恢复不变', () => {
    renderControl(); openMenu()
    expect(rowIds()[0]).toBe('guide')
    expect(rowIds()).toHaveLength(8)
    fireEvent.change(screen.getByRole('combobox', { name: '搜索技能' }), { target: { value: '绝对不存在的技能关键词' } })
    expect(screen.getByText('没有找到匹配的技能')).toBeTruthy()
    fireEvent.keyDown(screen.getByRole('combobox', { name: '搜索技能' }), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '技能' }))
  })
})
