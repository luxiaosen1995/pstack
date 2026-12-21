import {
  memo, useCallback, useEffect, useId, useMemo, useRef, useState,
  type CSSProperties, type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import { createPortal } from 'react-dom'
import { SKILL_CATALOG } from '../shared/catalog.ts'
import { SKILL_GROUPS, type SkillCatalogEntry, type SkillGroupFilter } from '../shared/types.ts'
import { searchSkills } from '../shared/search.ts'
import { insertedSkillIds, planTokenInsertion } from '../shared/insertion.ts'
import { computeMenuPlacement, type MenuPlacement } from '../shared/placement.ts'

export interface PstackDraftSpan {
  readonly start: number
  readonly end: number
  readonly draftRev: number
}

/** 与 DSH conversation.input 的公开 InputActions 子集对齐。 */
export interface PstackInputActions {
  captureInsertion(): PstackDraftSpan
  insertText(text: string, span: PstackDraftSpan): boolean
}

export interface PstackInputState {
  readonly draft: string
  readonly draftRev?: number
  readonly phase?: string
}

export type PstackUseInput = <T>(selector: (state: PstackInputState) => T) => T

export interface PstackSkillsProps {
  readonly sessionId?: string
  readonly useInput?: PstackUseInput
  readonly inputActions?: PstackInputActions
}

interface Notice {
  readonly tone: 'info' | 'error'
  readonly text: string
}

function IconLayers({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
      <path d="M8 2.25 13.25 5 8 7.75 2.75 5 8 2.25Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M2.75 8 8 10.75 13.25 8M2.75 11 8 13.75 13.25 11" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function IconChevron() {
  return (
    <svg className="pstack-chevron" width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden="true" focusable="false">
      <path d="m3 4.75 3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function IconSearch({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
      <circle cx="7" cy="7" r="4.25" stroke="currentColor" strokeWidth="1.5" />
      <path d="m10.25 10.25 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function IconClose() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
      <path d="m4.5 4.5 7 7m0-7-7 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

function IconCheck({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
      <path d="m3.25 8.25 3 3 6.5-6.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

const NO_INSERTED: readonly string[] = []
const GROUP_FILTERS: readonly { readonly id: SkillGroupFilter; readonly label: string }[] = [
  { id: 'all', label: '全部' },
  ...SKILL_GROUPS,
]

interface SkillRowProps {
  readonly entry: SkillCatalogEntry
  readonly index: number
  readonly active: boolean
  readonly inserted: boolean
  readonly optionId: string
  readonly onHover: (index: number) => void
  readonly onSelect: (entry: SkillCatalogEntry) => void
}

const SkillRow = memo(function SkillRow({ entry, index, active, inserted, optionId, onHover, onSelect }: SkillRowProps) {
  return (
    <button
      id={optionId}
      className="pstack-row"
      type="button"
      role="option"
      tabIndex={-1}
      aria-selected={active}
      data-active={active ? 'true' : 'false'}
      onMouseDown={event => event.preventDefault()}
      onMouseMove={() => { if (!active) onHover(index) }}
      onClick={() => onSelect(entry)}
    >
      <div className="pstack-row-main">
        <div className="pstack-row-top">
          <span className="pstack-row-title">{entry.title}</span>
          <span className="pstack-row-id">{entry.id}</span>
        </div>
        <p className="pstack-row-summary">{entry.summary}</p>
        {entry.externalTools ? <p className="pstack-row-external">需外部工具：{entry.externalTools}</p> : null}
        {entry.note ? <p className="pstack-row-note">提示：{entry.note}</p> : null}
      </div>
      {inserted ? <span className="pstack-badge"><IconCheck size={11} />已引用</span> : null}
    </button>
  )
})

function IconNotice({ tone }: { tone: 'info' | 'error' }) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
      <circle cx="8" cy="8" r="6.1" stroke="currentColor" strokeWidth="1.4" />
      {tone === 'error'
        ? <path d="M8 4.9v3.7M8 10.9v.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        : <path d="M8 7.2v4M8 5v.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />}
    </svg>
  )
}

/** 选择后把焦点还给同一输入卡里的编辑器；找不到时退回触发按钮。 */
function focusComposer(anchor: HTMLElement | null, fallback: HTMLElement | null): void {
  try {
    let node: HTMLElement | null = anchor
    for (let depth = 0; node !== null && depth < 10; depth += 1, node = node.parentElement) {
      if (node === document.body) break
      const editor = node.querySelector<HTMLElement>('[contenteditable="true"]')
      if (editor !== null && editor !== anchor) {
        editor.focus({ preventScroll: true })
        // 原生 focus 会把浏览器选区放回旧位置；把光标折到编辑器末尾（刚插入的引用与尾随空格之后），
        // 这样选完技能可以直接继续键入任务文本，slash 引用仍位于草稿开头。
        try {
          const view = editor.ownerDocument.defaultView
          const selection = view?.getSelection()
          if (selection) {
            const range = editor.ownerDocument.createRange()
            range.selectNodeContents(editor)
            range.collapse(false)
            selection.removeAllRanges()
            selection.addRange(range)
            // 通知编辑器框架（如 Lexical）读取新的 DOM 选区。
            editor.dispatchEvent(new Event('selectionchange', { bubbles: true }))
          }
        } catch { /* 选区不可用时至少已归还焦点 */ }
        return
      }
    }
    fallback?.focus({ preventScroll: true })
  } catch {
    try { fallback?.focus() } catch { /* 焦点恢复失败不影响已插入的草稿 */ }
  }
}

function samePlacement(a: MenuPlacement, b: MenuPlacement): boolean {
  return a.side === b.side && a.left === b.left && a.width === b.width
    && a.maxHeight === b.maxHeight && a.top === b.top && a.bottom === b.bottom
}

export function PstackSkillsButton({ input, inputActions, sessionId }: {
  input?: PstackInputState
  inputActions?: PstackInputActions
  sessionId?: string
}): React.ReactElement {
  const baseId = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const titleId = 'pstack-title-' + baseId
  const searchId = 'pstack-search-' + baseId
  const listboxId = 'pstack-listbox-' + baseId
  const [menuOpen, setMenuOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState<SkillGroupFilter>('all')
  const [activeIndex, setActiveIndex] = useState(0)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [placement, setPlacement] = useState<MenuPlacement | null>(null)
  const placementRef = useRef<MenuPlacement | null>(null)
  const [liveMessage, setLiveMessage] = useState('')
  const buttonRef = useRef<HTMLButtonElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const searchRef = useRef<HTMLInputElement | null>(null)
  const latestDraftRef = useRef(input?.draft ?? '')
  const busyRef = useRef(false)
  const mountedRef = useRef(true)
  const sessionRef = useRef(sessionId)
  const keyboardNavRef = useRef(false)
  latestDraftRef.current = input?.draft ?? ''

  const phase = input?.phase ?? 'plain'
  const live = Boolean(input && inputActions)
  const locked = !live || phase !== 'plain'
  const draft = input?.draft ?? ''
  // 菜单关闭时草稿仍会随键入更新，但不做引用扫描、搜索或列表分组。
  const inserted = useMemo(() => (menuOpen ? insertedSkillIds(draft) : NO_INSERTED), [draft, menuOpen])
  const insertedSet = useMemo(() => new Set(inserted), [inserted])

  const filtered = useMemo(() => (menuOpen ? searchSkills(SKILL_CATALOG, query, group) : []), [menuOpen, query, group])
  const sections = useMemo(() => {
    let index = 0
    return SKILL_GROUPS.map(item => ({
      group: item,
      items: filtered.filter(entry => entry.group === item.id).map(entry => ({ entry, index: index++ })),
    })).filter(section => section.items.length > 0)
  }, [filtered])
  const flat = useMemo(() => sections.flatMap(section => section.items.map(item => item.entry)), [sections])
  const safeActive = flat.length === 0 ? -1 : Math.min(Math.max(activeIndex, 0), flat.length - 1)
  const activeEntry = safeActive >= 0 ? flat[safeActive] : undefined
  const optionId = useCallback((id: string) => 'pstack-opt-' + baseId + '-' + id, [baseId])

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  useEffect(() => {
    // 查询或分组变化才需要回到首项；已经是 0 时返回同一状态，避免无意义的第二次提交。
    setActiveIndex(current => (current === 0 ? current : 0))
  }, [query, group])

  useEffect(() => {
    if (menuOpen && phase !== 'plain') closeMenu(false)
  }, [phase, menuOpen])

  useEffect(() => {
    if (sessionRef.current !== sessionId) {
      sessionRef.current = sessionId
      closeMenu(false)
      setLiveMessage('')
    }
  }, [sessionId])

  const measure = useCallback((): MenuPlacement | null => {
    const anchor = buttonRef.current
    if (!anchor) return null
    const rect = anchor.getBoundingClientRect()
    return computeMenuPlacement(
      { left: rect.left, top: rect.top, bottom: rect.bottom, right: rect.right },
      { width: window.innerWidth, height: window.innerHeight },
    )
  }, [])

  function closeMenu(restoreFocus: boolean): void {
    placementRef.current = null
    setMenuOpen(false)
    setPlacement(null)
    setNotice(null)
    if (restoreFocus) {
      try { buttonRef.current?.focus({ preventScroll: true }) } catch { /* 忽略失焦恢复失败 */ }
    }
  }

  const closeMenuRef = useRef(closeMenu)
  closeMenuRef.current = closeMenu

  const menuVisible = menuOpen && placement !== null

  // 浮层在定位完成后才真正挂到 body；这时再把焦点送进搜索框。
  useEffect(() => {
    if (!menuVisible) return
    try { searchRef.current?.focus({ preventScroll: true }) } catch { /* 焦点仍在菜单内 */ }
  }, [menuVisible])

  useEffect(() => {
    if (!menuOpen) return
    const onResizeOrScroll = (): void => {
      const next = measure()
      if (next === null) return
      const previous = placementRef.current
      if (previous !== null && samePlacement(previous, next)) return
      placementRef.current = next
      setPlacement(next)
    }
    const onPointerDown = (event: PointerEvent): void => {
      const target = event.target instanceof Node ? event.target : null
      if (target && (menuRef.current?.contains(target) || buttonRef.current?.contains(target))) return
      closeMenuRef.current(false)
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      closeMenuRef.current(true)
    }
    window.addEventListener('resize', onResizeOrScroll)
    window.addEventListener('scroll', onResizeOrScroll, true)
    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      window.removeEventListener('resize', onResizeOrScroll)
      window.removeEventListener('scroll', onResizeOrScroll, true)
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('keydown', onKeyDown, true)
    }
  }, [menuOpen, measure])

  useEffect(() => {
    if (!menuOpen || !activeEntry || !keyboardNavRef.current) return
    keyboardNavRef.current = false
    const element = document.getElementById(optionId(activeEntry.id))
    if (element && typeof element.scrollIntoView === 'function') {
      try { element.scrollIntoView({ block: 'nearest' }) } catch { /* 不可滚动时保持原位置 */ }
    }
  }, [menuOpen, activeEntry?.id, optionId])

  function toggleMenu(): void {
    if (locked) return
    if (menuOpen) { closeMenu(false); return }
    const nextPlacement = measure()
    if (nextPlacement === null) return
    // 跳过没有变化的字段，首次打开只需提交定位与打开状态。
    if (query !== '') setQuery('')
    if (group !== 'all') setGroup('all')
    if (activeIndex !== 0) setActiveIndex(0)
    if (notice !== null) setNotice(null)
    placementRef.current = nextPlacement
    setPlacement(nextPlacement)
    setMenuOpen(true)
  }

  const handleHover = useCallback((index: number): void => {
    keyboardNavRef.current = false
    setActiveIndex(current => (current === index ? current : index))
  }, [])

  const handleSelect = useCallback(async (entry: SkillCatalogEntry): Promise<void> => {
    if (!inputActions || busyRef.current || locked) return
    busyRef.current = true
    try {
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          const currentDraft = latestDraftRef.current
          const selection = inputActions.captureInsertion()
          const plan = planTokenInsertion(currentDraft, selection, entry.id)
          if (plan.kind === 'already') {
            if (mountedRef.current) {
              const text = '「' + entry.title + '」已经在输入框里了，不用重复选择。'
              setNotice({ tone: 'info', text })
              setLiveMessage(text)
            }
            return
          }
          if (plan.kind === 'invalid') {
            if (mountedRef.current) {
              const text = '没有找到这个技能条目，请关闭后重新打开菜单再选。'
              setNotice({ tone: 'error', text })
            }
            return
          }
          if (inputActions.insertText(plan.text, plan.span)) {
            if (mountedRef.current) {
              closeMenuRef.current(false)
              setLiveMessage('已插入技能引用：' + entry.title)
              focusComposer(buttonRef.current, buttonRef.current)
            }
            return
          }
        } catch {
          /* 草稿并发变化或动作暂不可用：只重试一次，仍失败就保留草稿并给出中文提示。 */
        }
        if (attempt === 0) await new Promise<void>(resolve => setTimeout(resolve, 0))
      }
      if (mountedRef.current) {
        const text = '没能插入技能引用，草稿可能刚被改动。请再选一次。'
        setNotice({ tone: 'error', text })
      }
    } finally {
      busyRef.current = false
    }
  }, [inputActions, locked])

  function onSearchKeyDown(event: ReactKeyboardEvent<HTMLInputElement>): void {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (flat.length > 0) { keyboardNavRef.current = true; setActiveIndex(safeActive < 0 ? 0 : (safeActive + 1) % flat.length) }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (flat.length > 0) { keyboardNavRef.current = true; setActiveIndex(safeActive <= 0 ? flat.length - 1 : safeActive - 1) }
    } else if (event.key === 'Home') {
      if (flat.length > 0) { event.preventDefault(); keyboardNavRef.current = true; setActiveIndex(0) }
    } else if (event.key === 'End') {
      if (flat.length > 0) { event.preventDefault(); keyboardNavRef.current = true; setActiveIndex(flat.length - 1) }
    } else if (event.key === 'Enter') {
      if (activeEntry) {
        event.preventDefault()
        void handleSelect(activeEntry)
      }
    }
  }

  function resetSearch(): void {
    setQuery('')
    setGroup('all')
    setNotice(null)
    try { searchRef.current?.focus({ preventScroll: true }) } catch { /* 忽略 */ }
  }

  const menuStyle: CSSProperties | undefined = placement === null ? undefined : placement.side === 'above'
    ? { left: placement.left, width: placement.width, maxHeight: placement.maxHeight, bottom: placement.bottom }
    : { left: placement.left, width: placement.width, maxHeight: placement.maxHeight, top: placement.top }
  const triggerTitle = locked
    ? (!live ? '当前没有可用的输入框' : '正在处理，完成后可选择技能')
    : '选择 pstack 技能'
  const filtering = query.trim() !== '' || group !== 'all'

  const menu = menuOpen && placement !== null ? createPortal(
    <div
      ref={menuRef}
      className="pstack-menu"
      role="dialog"
      aria-labelledby={titleId}
      data-side={placement.side}
      style={menuStyle}
    >
      <div className="pstack-head">
        <h2 id={titleId} className="pstack-title">选择 pstack 技能</h2>
        <span className="pstack-count" aria-live="polite">
          {filtering ? '找到 ' + filtered.length + ' 个技能' : SKILL_CATALOG.length + ' 个可用技能'}
        </span>
      </div>

      <div className="pstack-search">
        <IconSearch />
        <input
          ref={searchRef}
          id={searchId}
          type="text"
          value={query}
          onChange={event => setQuery(event.target.value)}
          onKeyDown={onSearchKeyDown}
          placeholder="搜索名称、用途或关键词…"
          aria-label="搜索技能"
          role="combobox"
          aria-expanded="true"
          aria-autocomplete="list"
          aria-controls={listboxId}
          aria-activedescendant={activeEntry ? optionId(activeEntry.id) : undefined}
          autoComplete="off"
          spellCheck={false}
        />
        {query !== '' ? (
          <button type="button" className="pstack-clear" aria-label="清除搜索" title="清除搜索"
            onClick={() => { setQuery(''); try { searchRef.current?.focus() } catch { /* 忽略 */ } }}>
            <IconClose />
          </button>
        ) : null}
      </div>

      <div className="pstack-filters" role="group" aria-label="按用途筛选">
        {GROUP_FILTERS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className="pstack-filter"
            aria-pressed={group === id}
            onClick={() => { setGroup(id); setNotice(null) }}
          >
            {label}
          </button>
        ))}
      </div>

      {notice ? (
        <div className="pstack-notice" data-tone={notice.tone} role={notice.tone === 'error' ? 'alert' : undefined}>
          <IconNotice tone={notice.tone} />
          <span>{notice.text}</span>
        </div>
      ) : null}

      <div className="pstack-list" id={listboxId} role="listbox" aria-label="pstack 技能">
        {flat.length === 0 ? (
          <div className="pstack-empty">
            <span className="pstack-empty-icon"><IconSearch size={17} /></span>
            <p className="pstack-empty-title">没有找到匹配的技能</p>
            <p className="pstack-empty-hint">换个更短的关键词，或者选择「全部」分组。</p>
            <button type="button" className="pstack-reset" onClick={resetSearch}>清除搜索条件</button>
          </div>
        ) : sections.map(section => (
          <div key={section.group.id} className="pstack-group" role="group" aria-label={section.group.label}>
            <div className="pstack-group-label" role="presentation">{section.group.label}</div>
            {section.items.map(({ entry, index }) => {
              return (
                <SkillRow
                  key={entry.id}
                  entry={entry}
                  index={index}
                  active={index === safeActive}
                  inserted={insertedSet.has(entry.id)}
                  optionId={optionId(entry.id)}
                  onHover={handleHover}
                  onSelect={handleSelect}
                />
              )
            })}
          </div>
        ))}
      </div>

      <div className="pstack-foot">
        <span className="pstack-touch-hint">点按一行即可插入</span>
        <span className="pstack-keys">
          <kbd>↑</kbd><kbd>↓</kbd><span className="pstack-key-text">选择</span>
          <kbd>Enter</kbd><span className="pstack-key-text">插入</span>
          <kbd>Esc</kbd><span>关闭</span>
        </span>
        {inserted.length > 0 ? <span className="pstack-foot-count">草稿已引用 {inserted.length} 个技能</span> : null}
      </div>
    </div>,
    document.body,
  ) : null

  return (
    <span className="pstack-root" data-pstack-control>
      <button
        ref={buttonRef}
        type="button"
        className="pstack-trigger"
        aria-label="技能"
        aria-haspopup="dialog"
        aria-expanded={menuOpen}
        aria-controls={menuOpen ? listboxId : undefined}
        title={triggerTitle}
        disabled={locked}
        onClick={toggleMenu}
      >
        <IconLayers />
        <span>技能</span>
        <IconChevron />
      </button>
      <span className="pstack-sr" role="status" aria-live="polite" aria-atomic="true">{liveMessage}</span>
      {menu}
    </span>
  )
}

/** 槽位组件：useInput 是 DSH 注入的标准 prop，这里只订阅草稿与阶段。 */
export function PstackSkillsControl({ sessionId, useInput, inputActions }: PstackSkillsProps): React.ReactElement {
  // 分别订阅原始值：宿主其它输入状态变化时，不因返回整个对象而让按钮跟着重渲染。
  const draft = useInput ? useInput(state => state.draft) : undefined
  const phase = useInput ? useInput(state => state.phase) : undefined
  const input = useInput ? { draft: draft ?? '', phase } : undefined
  return <PstackSkillsButton input={input} inputActions={inputActions} sessionId={sessionId} />
}

export default PstackSkillsControl
