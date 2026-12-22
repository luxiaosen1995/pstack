import {
  memo, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState,
  type CSSProperties, type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import { createPortal } from 'react-dom'
import { SKILL_CATALOG } from '../shared/catalog.ts'
import { SKILL_PREVIEWS } from '../shared/previews.ts'
import { SKILL_GROUPS, type SkillCatalogEntry, type SkillGroupFilter } from '../shared/types.ts'
import { searchSkills } from '../shared/search.ts'
import { insertedSkillIds, planBatchTokenInsertion, planTokenInsertion } from '../shared/insertion.ts'
import {
  createCombo, deleteCombo, loadComboStore, renameCombo, saveComboStore, setComboMembers, comboErrorMessage,
  type ComboLoadResult, type ComboStore, type SkillCombo, type StorageLike,
} from '../shared/combos.ts'
import { computeMenuPlacement, computePreviewPlacement, type MenuPlacement, type PreviewPlacement } from '../shared/placement.ts'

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

interface ComboEditorState {
  readonly mode: 'new' | 'edit'
  readonly comboId?: string
  readonly name: string
  readonly members: readonly string[]
}

interface RenameState {
  readonly id: string
  readonly name: string
}

const PREVIEW_DELAY_MS = 180
const CATALOG_IDS = SKILL_CATALOG.map(entry => entry.id)
const CATALOG_BY_ID = new Map(SKILL_CATALOG.map(entry => [entry.id, entry]))

function browserStorage(): StorageLike | null {
  try { return typeof window === 'undefined' ? null : window.localStorage } catch { return null }
}

function comboMatches(combo: SkillCombo, query: string): boolean {
  const normalized = query.normalize('NFKC').trim().toLocaleLowerCase()
  if (normalized === '') return true
  const fields = [
    combo.name,
    ...combo.skillIds.flatMap(id => {
      const entry = CATALOG_BY_ID.get(id)
      return entry === undefined ? [id] : [id, entry.title, entry.summary]
    }),
  ].map(value => value.toLocaleLowerCase())
  const compact = fields.map(value => value.replace(/\s+/gu, ''))
  const haystack = [...fields, ...compact, compact.join('')]
  return normalized.split(/\s+/u).every(token => haystack.some(field => field.includes(token)))
}

function toggleId(ids: readonly string[], id: string): string[] {
  return ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id]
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
  readonly checked: boolean
  readonly checkTabIndex: number
  readonly checkboxId: string
  readonly optionId: string
  readonly checkLabel: string
  readonly onHover: (index: number, id: string) => void
  readonly onSelect: (entry: SkillCatalogEntry) => void
  readonly onToggle: (id: string) => void
  readonly onCheckKeyDown: (event: ReactKeyboardEvent<HTMLInputElement>, index: number) => void
}

const SkillRow = memo(function SkillRow({
  entry, index, active, inserted, checked, checkTabIndex, checkboxId, optionId, checkLabel, onHover, onSelect, onToggle, onCheckKeyDown,
}: SkillRowProps) {
  return (
    <div className="pstack-row-wrap" data-active={active ? 'true' : 'false'} data-checked={checked ? 'true' : 'false'}>
      <button
        id={optionId}
        className="pstack-row"
        type="button"
        role="option"
        tabIndex={-1}
        aria-selected={active}
        data-active={active ? 'true' : 'false'}
        onMouseDown={event => event.preventDefault()}
        onMouseMove={() => onHover(index, entry.id)}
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
      <label className="pstack-row-check" title={checkLabel}>
        <input
          id={checkboxId}
          type="checkbox"
          checked={checked}
          tabIndex={checkTabIndex}
          aria-label={checkLabel}
          onChange={() => onToggle(entry.id)}
          onKeyDown={event => onCheckKeyDown(event, index)}
        />
      </label>
    </div>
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
        try {
          const view = editor.ownerDocument.defaultView
          const selection = view?.getSelection()
          if (selection) {
            const range = editor.ownerDocument.createRange()
            range.selectNodeContents(editor)
            range.collapse(false)
            selection.removeAllRanges()
            selection.addRange(range)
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

function samePreviewPlacement(a: PreviewPlacement | null, b: PreviewPlacement): boolean {
  return a !== null && a.side === b.side && a.left === b.left && a.top === b.top
    && a.width === b.width && a.minHeight === b.minHeight && a.maxHeight === b.maxHeight
}

interface BatchInsertOutcome {
  readonly status: 'ignored' | 'none' | 'inserted' | 'failed'
  readonly insertedIds: readonly string[]
  readonly skippedIds: readonly string[]
}

function comboMemberSummary(combo: SkillCombo): string {
  if (combo.skillIds.length === 0) return '暂无可用成员 · 请编辑成员或删除'
  const names = combo.skillIds.map(id => CATALOG_BY_ID.get(id)?.title ?? id)
  return combo.skillIds.length + ' 个技能：' + names.join('、')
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
  const editorNameId = 'pstack-combo-name-' + baseId
  const [menuOpen, setMenuOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState<SkillGroupFilter>('all')
  const [view, setView] = useState<'skills' | 'combos'>('skills')
  const [activeIndex, setActiveIndex] = useState(0)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [placement, setPlacement] = useState<MenuPlacement | null>(null)
  const placementRef = useRef<MenuPlacement | null>(null)
  const [liveMessage, setLiveMessage] = useState('')
  const [comboState, setComboState] = useState<ComboLoadResult>(() => loadComboStore(browserStorage(), CATALOG_IDS))
  const [checkedIds, setCheckedIds] = useState<readonly string[]>([])
  const [editor, setEditor] = useState<ComboEditorState | null>(null)
  const [renaming, setRenaming] = useState<RenameState | null>(null)
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [previewId, setPreviewId] = useState<string | null>(null)
  const [previewPlacement, setPreviewPlacement] = useState<PreviewPlacement | null>(null)
  const buttonRef = useRef<HTMLButtonElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const previewRef = useRef<HTMLElement | null>(null)
  const searchRef = useRef<HTMLInputElement | null>(null)
  const editorNameRef = useRef<HTMLInputElement | null>(null)
  const renameRef = useRef<HTMLInputElement | null>(null)
  const previewTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const focusCheckboxRef = useRef(false)
  const focusComboIdRef = useRef<string | null>(null)
  const latestDraftRef = useRef(input?.draft ?? '')
  const busyRef = useRef(false)
  const mountedRef = useRef(true)
  const sessionRef = useRef(sessionId)
  const keyboardNavRef = useRef(false)
  latestDraftRef.current = input?.draft ?? ''
  const store = comboState.store

  const phase = input?.phase ?? 'plain'
  const live = Boolean(input && inputActions)
  const locked = !live || phase !== 'plain'
  const draft = input?.draft ?? ''
  const inserted = useMemo(() => (menuOpen ? insertedSkillIds(draft) : NO_INSERTED), [draft, menuOpen])
  const insertedSet = useMemo(() => new Set(inserted), [inserted])

  const editing = editor !== null
  const comboMode = view === 'combos' && !editing
  const filtered = useMemo(() => (menuOpen ? searchSkills(SKILL_CATALOG, query, group) : []), [menuOpen, query, group])
  const sections = useMemo(() => {
    let index = 0
    return SKILL_GROUPS.map(item => ({
      group: item,
      items: filtered.filter(entry => entry.group === item.id).map(entry => ({ entry, index: index++ })),
    })).filter(section => section.items.length > 0)
  }, [filtered])
  const flat = useMemo(() => sections.flatMap(section => section.items.map(item => item.entry)), [sections])
  const visibleCombos = useMemo(() => (menuOpen ? store.combos.filter(combo => comboMatches(combo, query)) : []), [menuOpen, store.combos, query])
  const visibleCount = comboMode ? visibleCombos.length : flat.length
  const safeActive = visibleCount === 0 ? -1 : Math.min(Math.max(activeIndex, 0), visibleCount - 1)
  const activeEntry = !comboMode && safeActive >= 0 ? flat[safeActive] : undefined
  const activeCombo = comboMode && safeActive >= 0 ? visibleCombos[safeActive] : undefined
  const optionId = useCallback((id: string) => 'pstack-opt-' + baseId + '-' + id, [baseId])
  const checkboxId = useCallback((id: string) => 'pstack-check-' + baseId + '-' + id, [baseId])
  const comboOptionId = useCallback((id: string) => 'pstack-combo-' + baseId + '-' + id, [baseId])
  const activeDomId = comboMode ? (activeCombo === undefined ? undefined : comboOptionId(activeCombo.id)) : (activeEntry === undefined ? undefined : optionId(activeEntry.id))
  const previewEntry = previewId === null ? undefined : CATALOG_BY_ID.get(previewId)
  const previewText = previewId === null ? undefined : SKILL_PREVIEWS[previewId]

  const clearPreview = useCallback((): void => {
    if (previewTimerRef.current !== null) {
      clearTimeout(previewTimerRef.current)
      previewTimerRef.current = null
    }
    setPreviewId(null)
    setPreviewPlacement(null)
  }, [])

  /** 指针进入预览后取消尚未触发的换行计时，避免滑动途中残留的行把正文切走。 */
  const holdPreview = useCallback((): void => {
    if (previewTimerRef.current !== null) {
      clearTimeout(previewTimerRef.current)
      previewTimerRef.current = null
    }
  }, [])

  const showPreviewNow = useCallback((id: string): void => {
    if (previewTimerRef.current !== null) {
      clearTimeout(previewTimerRef.current)
      previewTimerRef.current = null
    }
    setPreviewId(id)
  }, [])

  const schedulePreview = useCallback((id: string): void => {
    if (previewTimerRef.current !== null) clearTimeout(previewTimerRef.current)
    previewTimerRef.current = setTimeout(() => {
      previewTimerRef.current = null
      if (mountedRef.current) setPreviewId(id)
    }, PREVIEW_DELAY_MS)
  }, [])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (previewTimerRef.current !== null) { clearTimeout(previewTimerRef.current); previewTimerRef.current = null }
    }
  }, [])

  useEffect(() => {
    setActiveIndex(current => (current === 0 ? current : 0))
    keyboardNavRef.current = false
    clearPreview()
  }, [query, group, view, editing, clearPreview])

  useEffect(() => {
    if (menuOpen && phase !== 'plain') closeMenu(false)
  }, [phase, menuOpen])

  useEffect(() => {
    if (sessionRef.current !== sessionId) {
      sessionRef.current = sessionId
      closeMenu(false)
      setCheckedIds([])
      setLiveMessage('')
    }
  }, [sessionId])

  const menuVisible = menuOpen && placement !== null

  useEffect(() => {
    if (!menuVisible) return
    if (editor !== null) {
      try { editorNameRef.current?.focus({ preventScroll: true }) } catch { /* 焦点留在菜单内 */ }
    } else {
      try { searchRef.current?.focus({ preventScroll: true }) } catch { /* 焦点仍在菜单内 */ }
    }
  }, [menuVisible, editor?.mode, editor?.comboId])

  useEffect(() => {
    if (!menuVisible || renaming === null) return
    try { renameRef.current?.focus({ preventScroll: true }); renameRef.current?.select() } catch { /* 焦点留在菜单内 */ }
  }, [menuVisible, renaming?.id])

  useEffect(() => {
    if (!menuVisible || view !== 'combos' || editor !== null || focusComboIdRef.current === null) return
    const id = focusComboIdRef.current
    focusComboIdRef.current = null
    try { document.getElementById(comboOptionId(id))?.focus({ preventScroll: true }) } catch { /* 焦点留在菜单内 */ }
  }, [menuVisible, view, editor, renaming, store.combos, comboOptionId])

  useEffect(() => {
    const measure = (): MenuPlacement | null => {
      const anchor = buttonRef.current
      if (!anchor) return null
      const rect = anchor.getBoundingClientRect()
      return computeMenuPlacement(
        { left: rect.left, top: rect.top, bottom: rect.bottom, right: rect.right },
        { width: window.innerWidth, height: window.innerHeight },
      )
    }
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
      if (target && (menuRef.current?.contains(target) || buttonRef.current?.contains(target) || previewRef.current?.contains(target))) return
      closeMenuRef.current(false)
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      const target = event.target instanceof Element ? event.target : null
      if (target?.closest('[data-pstack-local-escape]')) return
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
  }, [menuOpen])

  useEffect(() => {
    if (!menuOpen || activeDomId === undefined || !keyboardNavRef.current) return
    keyboardNavRef.current = false
    const element = document.getElementById(activeDomId)
    if (element && typeof element.scrollIntoView === 'function') {
      try { element.scrollIntoView({ block: 'nearest' }) } catch { /* 不可滚动时保持原位置 */ }
    }
  }, [menuOpen, activeDomId])

  useLayoutEffect(() => {
    if (!menuOpen || previewId === null) {
      setPreviewPlacement(null)
      return
    }
    const update = (): void => {
      const menuElement = menuRef.current
      const option = document.getElementById(optionId(previewId))
      const anchor = option?.closest<HTMLElement>('.pstack-row-wrap') ?? null
      if (!menuElement || !anchor) {
        setPreviewPlacement(null)
        return
      }
      const listRect = anchor.closest<HTMLElement>('.pstack-list')?.getBoundingClientRect()
      const anchorRect = anchor.getBoundingClientRect()
      if (listRect && listRect.height > 0 && (anchorRect.bottom <= listRect.top || anchorRect.top >= listRect.bottom)) {
        setPreviewPlacement(null)
        return
      }
      const next = computePreviewPlacement(
        anchorRect,
        menuElement.getBoundingClientRect(),
        { width: window.innerWidth, height: window.innerHeight },
      )
      setPreviewPlacement(current => (current !== null && samePreviewPlacement(current, next) ? current : next))
    }
    update()
    let frame: number | null = null
    const schedule = (): void => {
      if (frame !== null) return
      if (typeof requestAnimationFrame === 'function') {
        frame = requestAnimationFrame(() => { frame = null; update() })
      } else update()
    }
    window.addEventListener('resize', schedule)
    window.addEventListener('scroll', schedule, true)
    return () => {
      if (frame !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('scroll', schedule, true)
    }
  }, [menuOpen, previewId, placement, optionId])

  useEffect(() => {
    if (!menuOpen || !focusCheckboxRef.current || activeEntry === undefined) return
    focusCheckboxRef.current = false
    try { document.getElementById(checkboxId(activeEntry.id))?.focus({ preventScroll: true }) } catch { /* 不改活动项 */ }
  }, [menuOpen, safeActive, activeEntry?.id, checkboxId])

  function clearTransient(): void {
    setNotice(null)
    setEditor(null)
    setRenaming(null)
    setDeleteConfirmId(null)
    setPickerOpen(false)
    clearPreview()
  }

  function closeMenu(restoreFocus: boolean): void {
    placementRef.current = null
    setMenuOpen(false)
    setPlacement(null)
    setView('skills')
    setActiveIndex(0)
    clearTransient()
    if (restoreFocus) {
      try { buttonRef.current?.focus({ preventScroll: true }) } catch { /* 忽略失焦恢复失败 */ }
    }
  }

  const closeMenuRef = useRef(closeMenu)
  closeMenuRef.current = closeMenu

  function toggleMenu(): void {
    if (locked) return
    if (menuOpen) { closeMenu(false); return }
    if (phase !== 'plain') return
    const anchor = buttonRef.current
    if (anchor === null) return
    const rect = anchor.getBoundingClientRect()
    const nextPlacement = computeMenuPlacement(
      { left: rect.left, top: rect.top, bottom: rect.bottom, right: rect.right },
      { width: window.innerWidth, height: window.innerHeight },
    )
    if (query !== '') setQuery('')
    if (group !== 'all') setGroup('all')
    if (view !== 'skills') setView('skills')
    if (activeIndex !== 0) setActiveIndex(0)
    clearTransient()
    placementRef.current = nextPlacement
    setPlacement(nextPlacement)
    setMenuOpen(true)
  }

  const handleHover = useCallback((index: number, id: string): void => {
    keyboardNavRef.current = false
    setActiveIndex(current => (current === index ? current : index))
    schedulePreview(id)
  }, [schedulePreview])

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
            if (mountedRef.current) setNotice({ tone: 'error', text: '没有找到这个技能条目，请关闭后重新打开菜单再选。' })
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
      if (mountedRef.current) setNotice({ tone: 'error', text: '没能插入技能引用，草稿可能刚被改动。请再选一次。' })
    } finally { busyRef.current = false }
  }, [inputActions, locked])

  /** 组合与“确认所选”共用：按有序 id 一次规划、只提交一次 insertText，失败最多重试一次。 */
  const runBatchInsertion = useCallback(async (ids: readonly string[]): Promise<BatchInsertOutcome> => {
    if (!inputActions || locked) return { status: 'ignored', insertedIds: [], skippedIds: [] }
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const selection = inputActions.captureInsertion()
        const plan = planBatchTokenInsertion(latestDraftRef.current, selection, ids)
        if (plan.kind === 'none') return { status: 'none', insertedIds: plan.insertedIds, skippedIds: plan.skippedIds }
        if (inputActions.insertText(plan.text, plan.span)) {
          return { status: 'inserted', insertedIds: plan.insertedIds, skippedIds: plan.skippedIds }
        }
      } catch {
        /* 草稿并发变化或动作暂不可用：只重试一次，不制造半截插入。 */
      }
      if (attempt === 0) await new Promise<void>(resolve => setTimeout(resolve, 0))
    }
    return { status: 'failed', insertedIds: [], skippedIds: [] }
  }, [inputActions, locked])

  const handleComboApply = useCallback(async (combo: SkillCombo): Promise<void> => {
    if (!inputActions || busyRef.current || locked) return
    busyRef.current = true
    try {
      const outcome = await runBatchInsertion(combo.skillIds)
      if (!mountedRef.current || outcome.status === 'ignored') return
      if (outcome.status === 'none') {
        let text: string
        if (outcome.insertedIds.length === 0 && outcome.skippedIds.length === 0) text = '组合「' + combo.name + '」里还没有可用的技能，请先编辑成员或删除它。'
        else text = '组合「' + combo.name + '」里的技能都已经在输入框里了，不用重复选择。'
        setNotice({ tone: 'info', text })
        setLiveMessage(text)
        return
      }
      if (outcome.status === 'inserted') {
        closeMenuRef.current(false)
        const skipped = outcome.skippedIds.length > 0 ? '，已跳过 ' + outcome.skippedIds.length + ' 个已引用技能' : ''
        setLiveMessage('已插入组合「' + combo.name + '」：' + outcome.insertedIds.length + ' 个技能' + skipped)
        focusComposer(buttonRef.current, buttonRef.current)
        return
      }
      setNotice({ tone: 'error', text: '没能插入这个组合，草稿可能刚被改动。请再选一次。' })
    } finally { busyRef.current = false }
  }, [inputActions, locked, runBatchInsertion])

  const handleCheckedConfirm = useCallback(async (): Promise<void> => {
    const selected = [...checkedIds]
    if (selected.length === 0 || !inputActions || busyRef.current || locked) return
    busyRef.current = true
    try {
      const outcome = await runBatchInsertion(selected)
      if (!mountedRef.current || outcome.status === 'ignored') return
      if (outcome.status === 'inserted') {
        closeMenuRef.current(false)
        setCheckedIds([])
        const skipped = outcome.skippedIds.length > 0 ? '，已跳过 ' + outcome.skippedIds.length + ' 个已引用技能' : ''
        setLiveMessage('已插入所选技能：' + outcome.insertedIds.length + ' 个' + skipped)
        focusComposer(buttonRef.current, buttonRef.current)
        return
      }
      if (outcome.status === 'none') {
        const text = outcome.insertedIds.length === 0 && outcome.skippedIds.length === 0
          ? '没有可插入的所选技能，请重新勾选后再试。'
          : '勾选的技能都已经在输入框里了，不用重复选择。'
        setNotice({ tone: 'info', text })
        setLiveMessage(text)
        return
      }
      const text = '没能插入所选技能，草稿可能刚被改动。请再选一次。'
      setNotice({ tone: 'error', text })
      setLiveMessage(text)
    } finally { busyRef.current = false }
  }, [checkedIds, inputActions, locked, runBatchInsertion])

  const handleCheckedToggle = useCallback((id: string): void => {
    setCheckedIds(current => toggleId(current, id))
    setNotice(null)
  }, [])

  const handleEditorToggle = useCallback((id: string): void => {
    setEditor(current => current === null ? current : { ...current, members: toggleId(current.members, id) })
    setNotice(null)
  }, [])

  function activateEntry(entry: SkillCatalogEntry): void {
    if (editor !== null) handleEditorToggle(entry.id)
    else void handleSelect(entry)
  }

  function onCheckKeyDown(event: ReactKeyboardEvent<HTMLInputElement>, index: number): void {
    if (event.nativeEvent.isComposing) return
    if (flat.length === 0) return
    let next = index
    if (event.key === 'ArrowDown') next = (index + 1) % flat.length
    else if (event.key === 'ArrowUp') next = index <= 0 ? flat.length - 1 : index - 1
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = flat.length - 1
    else return
    event.preventDefault()
    keyboardNavRef.current = true
    focusCheckboxRef.current = true
    setActiveIndex(next)
    const entry = flat[next]
    if (entry !== undefined) showPreviewNow(entry.id)
  }

  function shiftActive(delta: number): void {
    if (comboMode) {
      if (visibleCombos.length === 0) return
      keyboardNavRef.current = true
      setActiveIndex(safeActive < 0 ? 0 : (safeActive + delta + visibleCombos.length) % visibleCombos.length)
      clearPreview()
      return
    }
    if (flat.length > 0) {
      keyboardNavRef.current = true
      const next = safeActive < 0 ? 0 : (safeActive + delta + flat.length) % flat.length
      setActiveIndex(next)
      const entry = flat[next]
      if (entry !== undefined) showPreviewNow(entry.id)
    }
  }

  function onSearchKeyDown(event: ReactKeyboardEvent<HTMLInputElement>): void {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'ArrowDown') { event.preventDefault(); shiftActive(1) }
    else if (event.key === 'ArrowUp') { event.preventDefault(); shiftActive(-1) }
    else if (event.key === 'Home') {
      if (visibleCount > 0) { event.preventDefault(); keyboardNavRef.current = true; setActiveIndex(0); if (activeEntry !== undefined && !comboMode) showPreviewNow(flat[0]?.id ?? ''); clearComboPreviewForMode() }
    } else if (event.key === 'End') {
      if (visibleCount > 0) {
        event.preventDefault(); keyboardNavRef.current = true; setActiveIndex(visibleCount - 1)
        if (comboMode) clearPreview(); else { const entry = flat[flat.length - 1]; if (entry !== undefined) showPreviewNow(entry.id) }
      }
    } else if (event.key === 'Enter') {
      if (comboMode && activeCombo !== undefined) { event.preventDefault(); void handleComboApply(activeCombo) }
      else if (!comboMode && activeEntry !== undefined) { event.preventDefault(); activateEntry(activeEntry) }
    }
  }

  function clearComboPreviewForMode(): void {
    if (comboMode) clearPreview()
  }

  function resetSearch(): void {
    setQuery('')
    setGroup('all')
    setNotice(null)
    setPickerOpen(false)
    clearPreview()
    try { searchRef.current?.focus({ preventScroll: true }) } catch { /* 忽略 */ }
  }

  function switchToGroup(id: SkillGroupFilter): void {
    setGroup(id)
    if (view === 'combos' && editor === null) { setView('skills'); setQuery('') }
    setNotice(null)
    setRenaming(null)
    setDeleteConfirmId(null)
    setPickerOpen(false)
    clearPreview()
  }

  function openCombosView(): void {
    setView('combos')
    setQuery('')
    setGroup('all')
    setEditor(null)
    setRenaming(null)
    setDeleteConfirmId(null)
    setPickerOpen(false)
    setNotice(null)
    clearPreview()
  }

  function persistStore(next: ComboStore): boolean {
    const saved = saveComboStore(browserStorage(), next)
    if (!saved.ok) {
      setNotice({ tone: 'error', text: saved.message })
      setLiveMessage(saved.message)
      return false
    }
    setComboState({ store: next, issues: [], writable: true })
    return true
  }

  function openNewCombo(): void {
    setView('combos')
    setQuery('')
    setGroup('all')
    setEditor({ mode: 'new', name: '', members: [...checkedIds] })
    setRenaming(null)
    setDeleteConfirmId(null)
    setPickerOpen(false)
    setNotice(null)
    clearPreview()
  }

  function startEditCombo(combo: SkillCombo): void {
    setView('combos')
    setQuery('')
    setGroup('all')
    setEditor({ mode: 'edit', comboId: combo.id, name: combo.name, members: [...combo.skillIds] })
    setRenaming(null)
    setDeleteConfirmId(null)
    setPickerOpen(false)
    setNotice(null)
    clearPreview()
  }

  function cancelEditor(): void {
    setEditor(null)
    setQuery('')
    setGroup('all')
    setNotice(null)
    clearPreview()
  }

  function saveEditor(): void {
    if (editor === null) return
    const result = editor.mode === 'new'
      ? createCombo(store, editor.name, editor.members, CATALOG_IDS)
      : editor.comboId === undefined
        ? { ok: false as const, code: 'combo-not-found' as const, message: comboErrorMessage('combo-not-found') }
        : setComboMembers(store, editor.comboId, editor.members, CATALOG_IDS)
    if (!result.ok) {
      setNotice({ tone: 'error', text: result.message })
      setLiveMessage(result.message)
      return
    }
    if (!persistStore(result.value.store)) return
    const combo = result.value.combo
    const text = editor.mode === 'new' ? '已创建组合「' + combo.name + '」。' : '已保存组合「' + combo.name + '」的成员。'
    setCheckedIds([])
    setEditor(null)
    setView('combos')
    setQuery('')
    setGroup('all')
    setRenaming(null)
    setDeleteConfirmId(null)
    setPickerOpen(false)
    focusComboIdRef.current = combo.id
    setNotice({ tone: 'info', text })
    setLiveMessage(text)
  }

  function startRename(combo: SkillCombo): void {
    setRenaming({ id: combo.id, name: combo.name })
    setDeleteConfirmId(null)
    setPickerOpen(false)
    setNotice(null)
  }

  function submitRename(): void {
    if (renaming === null) return
    const result = renameCombo(store, renaming.id, renaming.name)
    if (!result.ok) { setNotice({ tone: 'error', text: result.message }); return }
    if (!persistStore(result.value.store)) return
    const text = '已将组合改名为「' + result.value.combo.name + '」。'
    setRenaming(null)
    focusComboIdRef.current = result.value.combo.id
    setNotice({ tone: 'info', text })
    setLiveMessage(text)
  }

  function cancelRename(): void {
    const id = renaming?.id ?? null
    setRenaming(null)
    setNotice(null)
    if (id !== null) focusComboIdRef.current = id
  }

  function confirmDelete(combo: SkillCombo): void {
    const result = deleteCombo(store, combo.id)
    if (!result.ok) { setNotice({ tone: 'error', text: result.message }); return }
    if (!persistStore(result.value.store)) return
    setDeleteConfirmId(null)
    setNotice({ tone: 'info', text: '已删除组合「' + combo.name + '」，输入框里已有的引用不会被改动。' })
    setLiveMessage('已删除组合「' + combo.name + '」。')
    setActiveIndex(0)
  }

  function addCheckedToCombo(combo: SkillCombo): void {
    const extra = checkedIds.filter(id => !combo.skillIds.includes(id))
    if (extra.length === 0) {
      const text = '勾选的技能已经都在「' + combo.name + '」里了。'
      setNotice({ tone: 'info', text }); setLiveMessage(text)
      setPickerOpen(false)
      return
    }
    const result = setComboMembers(store, combo.id, [...combo.skillIds, ...extra], CATALOG_IDS)
    if (!result.ok) { setNotice({ tone: 'error', text: result.message }); return }
    if (!persistStore(result.value.store)) return
    const text = '已将 ' + extra.length + ' 个技能加入「' + combo.name + '」。'
    setCheckedIds([])
    setPickerOpen(false)
    setNotice({ tone: 'info', text })
    setLiveMessage(text)
  }

  function handleAddClick(): void {
    if (checkedIds.length === 0) return
    setNotice(null)
    if (store.combos.length === 0) openNewCombo()
    else setPickerOpen(true)
  }

  const menuStyle: CSSProperties | undefined = placement === null ? undefined : placement.side === 'above'
    ? { left: placement.left, width: placement.width, maxHeight: placement.maxHeight, bottom: placement.bottom }
    : { left: placement.left, width: placement.width, maxHeight: placement.maxHeight, top: placement.top }
  const triggerTitle = locked
    ? (!live ? '当前没有可用的输入框' : '正在处理，完成后可选择技能')
    : '选择 pstack 技能'
  const filteringSkills = query.trim() !== '' || group !== 'all'
  const countLabel = comboMode
    ? (query.trim() !== '' ? '找到 ' + visibleCombos.length + ' 个组合' : store.combos.length + ' 个自定义组合')
    : editing && editor !== null
      ? '已选 ' + editor.members.length + ' 个成员'
      : filteringSkills ? '找到 ' + filtered.length + ' 个技能' : SKILL_CATALOG.length + ' 个可用技能'
  const searchLabel = comboMode ? '搜索组合' : '搜索技能'
  const searchPlaceholder = comboMode ? '搜索组合名称或成员…' : '搜索名称、用途或关键词…'
  const checkLabel = (entry: SkillCatalogEntry): string => '选择「' + entry.title + '」加入组合'
  const selectedMembers = editor === null ? checkedIds : editor.members

  const menu = menuOpen && placement !== null ? createPortal(
    <div
      ref={menuRef}
      className="pstack-menu"
      role="dialog"
      aria-labelledby={titleId}
      data-side={placement.side}
      data-view={comboMode ? 'combos' : editing ? 'editor' : 'skills'}
      style={menuStyle}
    >
      <div className="pstack-head">
        <h2 id={titleId} className="pstack-title">选择 pstack 技能</h2>
        <span className="pstack-count" aria-live="polite">{countLabel}</span>
      </div>

      <div className="pstack-search">
        <IconSearch />
        <input
          ref={searchRef}
          id={searchId}
          type="text"
          value={query}
          onChange={event => { setQuery(event.target.value); setNotice(null) }}
          onKeyDown={onSearchKeyDown}
          placeholder={searchPlaceholder}
          aria-label={searchLabel}
          role="combobox"
          aria-expanded="true"
          aria-autocomplete="list"
          aria-controls={listboxId}
          aria-activedescendant={activeDomId}
          autoComplete="off"
          spellCheck={false}
        />
        {query !== '' ? (
          <button type="button" className="pstack-clear" aria-label="清除搜索" title="清除搜索"
            onClick={() => { setQuery(''); setNotice(null); try { searchRef.current?.focus() } catch { /* 忽略 */ } }}>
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
            aria-pressed={(view === 'skills' || editing) && group === id}
            onClick={() => switchToGroup(id)}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          className="pstack-filter pstack-filter-combos"
          aria-pressed={comboMode}
          onClick={openCombosView}
        >
          自定义组合<span className="pstack-filter-count" aria-hidden="true">{store.combos.length}</span>
        </button>
      </div>

      {editing && editor !== null ? (
        <div className="pstack-editor" role="group" aria-label={editor.mode === 'new' ? '新建自定义组合' : '编辑组合成员'}>
          <div className="pstack-editor-head">
            <button type="button" className="pstack-text-button" onClick={cancelEditor}>← 返回组合</button>
            <span className="pstack-editor-mode">{editor.mode === 'new' ? '新建组合' : '编辑成员'}</span>
          </div>
          <label className="pstack-editor-label" htmlFor={editorNameId}>组合名称</label>
          <input
            ref={editorNameRef}
            id={editorNameId}
            className="pstack-input"
            type="text"
            value={editor.name}
            placeholder="例如：发布前检查"
            readOnly={editor.mode === 'edit'}
            autoComplete="off"
            spellCheck={false}
            data-pstack-local-escape
            onChange={event => { setEditor({ ...editor, name: event.target.value }); setNotice(null) }}
            onKeyDown={event => {
              if (event.nativeEvent.isComposing) return
              if (event.key === 'Enter') { event.preventDefault(); event.stopPropagation(); saveEditor() }
              else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); cancelEditor() }
            }}
          />
          <div className="pstack-editor-row">
            <span className="pstack-editor-hint">在下方勾选成员，可搜索或切分组。</span>
            <button type="button" className="pstack-primary-button" onClick={saveEditor}>{editor.mode === 'new' ? '保存组合' : '保存成员'}</button>
            <button type="button" className="pstack-text-button" onClick={cancelEditor}>取消</button>
          </div>
        </div>
      ) : null}

      {notice ? (
        <div className="pstack-notice" data-tone={notice.tone} role={notice.tone === 'error' ? 'alert' : undefined}>
          <IconNotice tone={notice.tone} />
          <span>{notice.text}</span>
        </div>
      ) : null}
      {!notice && comboState.issues.length > 0 && !comboMode ? (
        <div className="pstack-notice" data-tone="info" role="status">{comboState.issues[0]}</div>
      ) : null}

      {comboMode ? (
        <div className="pstack-list pstack-combo-list" id={listboxId} role="listbox" aria-label="自定义组合">
          {visibleCombos.length === 0 ? (
            <div className="pstack-empty">
              <span className="pstack-empty-icon"><IconLayers size={17} /></span>
              <p className="pstack-empty-title">{store.combos.length === 0 ? '还没有自定义组合' : '没有找到匹配的组合'}</p>
              <p className="pstack-empty-hint">{store.combos.length === 0 ? '在技能列表右侧勾选几个技能，就能保存成常用组合。' : '换个更短的关键词，或清除搜索查看全部组合。'}</p>
              {store.combos.length === 0
                ? <button type="button" className="pstack-reset" onClick={openNewCombo}>新建组合</button>
                : <button type="button" className="pstack-reset" onClick={resetSearch}>清除搜索条件</button>}
            </div>
          ) : visibleCombos.map((combo, index) => {
            const active = index === safeActive
            if (renaming !== null && renaming.id === combo.id) {
              return (
                <div key={combo.id} className="pstack-combo-row" data-editing="true">
                  <label className="pstack-combo-rename-label" htmlFor={'rename-' + combo.id}>组合名称</label>
                  <input
                    ref={renameRef}
                    id={'rename-' + combo.id}
                    className="pstack-input"
                    type="text"
                    value={renaming.name}
                    data-pstack-local-escape
                    aria-label="新的组合名称"
                    onChange={event => { setRenaming({ id: combo.id, name: event.target.value }); setNotice(null) }}
                    onKeyDown={event => {
                      if (event.nativeEvent.isComposing) return
                      if (event.key === 'Enter') { event.preventDefault(); event.stopPropagation(); submitRename() }
                      else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); cancelRename() }
                    }}
                  />
                  <div className="pstack-combo-actions">
                    <button type="button" className="pstack-primary-button" onClick={submitRename}>保存名称</button>
                    <button type="button" className="pstack-text-button" onClick={cancelRename}>取消</button>
                  </div>
                </div>
              )
            }
            return (
              <div key={combo.id} className="pstack-combo-row" data-active={active ? 'true' : 'false'} data-confirming={deleteConfirmId === combo.id ? 'true' : 'false'}>
                <div className="pstack-combo-line">
                  <button
                    id={comboOptionId(combo.id)}
                    type="button"
                    role="option"
                    tabIndex={-1}
                    aria-selected={active}
                    data-active={active ? 'true' : 'false'}
                    className="pstack-combo-main"
                    onMouseDown={event => event.preventDefault()}
                    onMouseMove={() => { keyboardNavRef.current = false; setActiveIndex(current => current === index ? current : index); clearPreview() }}
                    onClick={() => { void handleComboApply(combo) }}
                  >
                    <span className="pstack-combo-icon"><IconLayers size={15} /></span>
                    <span className="pstack-combo-copy">
                      <span className="pstack-combo-name">{combo.name}</span>
                      <span className="pstack-combo-members">{comboMemberSummary(combo)}</span>
                    </span>
                  </button>
                  <div className="pstack-combo-actions">
                    <button type="button" className="pstack-mini-button" aria-label={'改名「' + combo.name + '」'} title="改名" onClick={() => startRename(combo)}>改名</button>
                    <button type="button" className="pstack-mini-button" aria-label={'编辑成员「' + combo.name + '」'} title="编辑成员" onClick={() => startEditCombo(combo)}>成员</button>
                    <button type="button" className="pstack-mini-button" aria-label={'删除「' + combo.name + '」'} title="删除组合" onClick={() => { setDeleteConfirmId(combo.id); setRenaming(null); setNotice(null) }}>删除</button>
                  </div>
                </div>
                {deleteConfirmId === combo.id ? (
                  <div className="pstack-combo-confirm" role="group" aria-label={'确认删除「' + combo.name + '」'}>
                    <span>删除「{combo.name}」？输入框已插入的引用不会改。</span>
                    <span className="pstack-combo-confirm-actions">
                      <button type="button" className="pstack-danger-button" onClick={() => confirmDelete(combo)}>确认删除</button>
                      <button type="button" className="pstack-text-button" onClick={() => { setDeleteConfirmId(null); focusComboIdRef.current = combo.id }}>取消</button>
                    </span>
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
      ) : (
        <div className="pstack-list" id={listboxId} role="listbox" aria-label={editing ? '选择组合成员' : 'pstack 技能'}>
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
                const inSelection = selectedMembers.includes(entry.id)
                return (
                  <SkillRow
                    key={entry.id}
                    entry={entry}
                    index={index}
                    active={index === safeActive}
                    inserted={insertedSet.has(entry.id)}
                    checked={inSelection}
                    checkTabIndex={index === safeActive ? 0 : -1}
                    checkboxId={checkboxId(entry.id)}
                    optionId={optionId(entry.id)}
                    checkLabel={checkLabel(entry)}
                    onHover={handleHover}
                    onSelect={activateEntry}
                    onToggle={editing ? handleEditorToggle : handleCheckedToggle}
                    onCheckKeyDown={onCheckKeyDown}
                  />
                )
              })}
            </div>
          ))}
        </div>
      )}

      {!comboMode && !editing && checkedIds.length > 0 ? (
        <div className="pstack-selection-bar" role="group" aria-label="已勾选的技能">
          <span className="pstack-selection-count">已勾选 {checkedIds.length} 个技能</span>
          <span className="pstack-selection-actions">
            <button type="button" className="pstack-secondary-button" aria-expanded={pickerOpen} onClick={handleAddClick}>加入组合</button>
            <button type="button" className="pstack-primary-button" onClick={() => { void handleCheckedConfirm() }}>确认所选</button>
            <button type="button" className="pstack-text-button" onClick={() => { setCheckedIds([]); setPickerOpen(false); setNotice(null); clearPreview() }}>清空勾选</button>
          </span>
        </div>
      ) : null}

      {!comboMode && !editing && pickerOpen && checkedIds.length > 0 ? (
        <div className="pstack-picker" role="group" aria-label="选择要加入的自定义组合">
          <div className="pstack-picker-head">
            <span>把 {checkedIds.length} 个技能加入…</span>
            <button type="button" className="pstack-clear" aria-label="收起组合选择" onClick={() => setPickerOpen(false)}><IconClose /></button>
          </div>
          <div className="pstack-picker-list">
            {store.combos.map(combo => (
              <button key={combo.id} type="button" className="pstack-picker-target" aria-label={'加入「' + combo.name + '」'} onClick={() => addCheckedToCombo(combo)}>
                <span>{combo.name}</span><span className="pstack-picker-target-count">{combo.skillIds.length} 个</span>
              </button>
            ))}
          </div>
          <button type="button" className="pstack-text-button pstack-picker-new" onClick={openNewCombo}>新建组合…</button>
        </div>
      ) : null}

      <div className="pstack-foot">
        <span className="pstack-touch-hint">{comboMode ? '点按组合即可批量插入' : editing ? '勾选成员，再保存组合' : '点按一行即可插入'}</span>
        <span className="pstack-keys">
          <kbd>↑</kbd><kbd>↓</kbd><span className="pstack-key-text">选择</span>
          <kbd>Enter</kbd><span className="pstack-key-text">{editing ? '勾选' : '插入'}</span>
          {!comboMode ? <><kbd>Space</kbd><span className="pstack-key-text">勾选</span></> : null}
          <kbd>Esc</kbd><span>关闭</span>
        </span>
        {inserted.length > 0 ? <span className="pstack-foot-count">草稿已引用 {inserted.length} 个技能</span> : null}
      </div>
    </div>,
    document.body,
  ) : null

  const preview = !comboMode && previewEntry !== undefined && previewText !== undefined && previewText !== '' && previewPlacement !== null
    ? createPortal(
      <aside
        ref={previewRef}
        className="pstack-preview"
        aria-label="技能正文预览"
        data-preview-id={previewEntry.id}
        data-placement={previewPlacement.side}
        style={{
          left: previewPlacement.left,
          top: previewPlacement.top,
          width: previewPlacement.width,
          minHeight: previewPlacement.minHeight,
          maxHeight: previewPlacement.maxHeight,
        }}
        onPointerEnter={holdPreview}
        onMouseEnter={holdPreview}
      >
        <div className="pstack-preview-head">
          <span className="pstack-preview-kicker">正文预览 · 节选</span>
          <strong className="pstack-preview-title">{previewEntry.title}</strong>
          <span className="pstack-preview-id">{previewEntry.id}</span>
        </div>
        {previewEntry.externalTools ? <p className="pstack-preview-external">需外部工具：{previewEntry.externalTools}</p> : null}
        <p className="pstack-preview-body">{previewText}</p>
      </aside>,
      document.body,
    )
    : null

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
      {preview}
    </span>
  )
}

/** 槽位组件：useInput 是 DSH 注入的标准 prop，这里只订阅草稿与阶段。 */
export function PstackSkillsControl({ sessionId, useInput, inputActions }: PstackSkillsProps): React.ReactElement {
  const draft = useInput ? useInput(state => state.draft) : undefined
  const phase = useInput ? useInput(state => state.phase) : undefined
  const input = useInput ? { draft: draft ?? '', phase } : undefined
  return <PstackSkillsButton input={input} inputActions={inputActions} sessionId={sessionId} />
}

export default PstackSkillsControl
