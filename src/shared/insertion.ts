import { dshSkillName, skillToken } from './types.ts'

export interface DraftSelection {
  readonly start: number
  readonly end: number
  readonly draftRev: number
}

export type InsertionPlan =
  | { readonly kind: 'insert'; readonly token: string; readonly text: string; readonly span: DraftSelection; readonly nextDraft: string }
  | { readonly kind: 'already'; readonly token: string }
  | { readonly kind: 'invalid' }

const SKILL_ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u
const TOKEN_RE = /(^|\s)\/pstack-([a-z0-9]+(?:-[a-z0-9]+)*)(?=\s|$)/gu

/** 返回草稿中已经出现的 pstack 技能 id（不含此前缀）；与 DSH 一样只认空白边界。 */
export function insertedSkillIds(draft: string): string[] {
  const ids: string[] = []
  for (const match of draft.matchAll(TOKEN_RE)) {
    const id = match[2]
    if (id !== undefined && !ids.includes(id)) ids.push(id)
  }
  return ids
}

/**
 * 计算一次无损插入。已有选区时落在选区末尾，绝不覆盖选中内容；
 * 在块首尾补足空白，保证结果满足 DSH 原生 /name 引用的空白边界。
 */
export function planTokenInsertion(draft: string, selection: DraftSelection, id: string): InsertionPlan {
  if (!SKILL_ID_RE.test(id)) return { kind: 'invalid' }
  const token = skillToken(id)
  if (insertedSkillIds(draft).includes(id)) return { kind: 'already', token }

  const length = draft.length
  const rawStart = Number.isFinite(selection.start) ? Math.trunc(selection.start) : length
  const rawEnd = Number.isFinite(selection.end) ? Math.trunc(selection.end) : rawStart
  const lower = Math.max(0, Math.min(rawStart, rawEnd, length))
  const upper = Math.max(lower, Math.min(Math.max(rawStart, rawEnd), length))
  // 有选区时使用其末尾的折叠点；折叠光标保持原位。
  const point = upper

  const before = draft.slice(0, point)
  const after = draft.slice(point)
  const lead = point > 0 && !/\s/u.test(draft[point - 1] ?? '') ? ' ' : ''
  const trail = point === length || !/\s/u.test(draft[point] ?? '') ? ' ' : ''
  const text = lead + token + trail
  return {
    kind: 'insert',
    token,
    text,
    span: { start: point, end: point, draftRev: selection.draftRev },
    nextDraft: before + text + after,
  }
}

/** 组件层重试时使用：只改变草稿修订号与插入点，重新计算同一套规则。 */
export function refreshedSelection(draft: string, draftRev: number): DraftSelection {
  const end = draft.length
  return { start: end, end, draftRev }
}


export interface BatchInsertionPlan {
  readonly kind: 'insert' | 'none'
  readonly token: string
  readonly text: string
  readonly span: DraftSelection
  readonly nextDraft: string
  readonly insertedIds: readonly string[]
  readonly skippedIds: readonly string[]
  readonly invalidIds: readonly string[]
}

/**
 * 组合等价于按成员顺序逐个选择：每个缺失技能只追加一次 token，跳过已存在/重复/非法 id。
 * 全程在同一个草稿版本上计算，调用方仍只执行一次 insertText。
 */
export function planBatchTokenInsertion(draft: string, selection: DraftSelection, ids: readonly string[]): BatchInsertionPlan {
  const existing = new Set(insertedSkillIds(draft))
  const insertedIds: string[] = []
  const skippedIds: string[] = []
  const invalidIds: string[] = []
  const seen = new Set<string>()
  let currentDraft = draft
  let point = clampPoint(draft, selection)
  for (const id of ids) {
    if (seen.has(id)) continue
    seen.add(id)
    if (!SKILL_ID_RE.test(id)) { invalidIds.push(id); continue }
    if (existing.has(id)) { skippedIds.push(id); continue }
    const plan = planTokenInsertion(currentDraft, { start: point, end: point, draftRev: selection.draftRev }, id)
    if (plan.kind !== 'insert') { invalidIds.push(id); continue }
    insertedIds.push(id)
    currentDraft = plan.nextDraft
    point = plan.span.start + plan.text.length
  }
  if (insertedIds.length === 0) return { kind: 'none', token: '', text: '', span: { start: point, end: point, draftRev: selection.draftRev }, nextDraft: draft, insertedIds, skippedIds, invalidIds }
  const text = currentDraft.slice(clampPoint(draft, selection), point)
  return { kind: 'insert', token: skillToken(insertedIds[0]), text, span: { start: clampPoint(draft, selection), end: clampPoint(draft, selection), draftRev: selection.draftRev }, nextDraft: currentDraft, insertedIds, skippedIds, invalidIds }
}

function clampPoint(draft: string, selection: DraftSelection): number {
  const length = draft.length
  const rawStart = Number.isFinite(selection.start) ? Math.trunc(selection.start) : length
  const rawEnd = Number.isFinite(selection.end) ? Math.trunc(selection.end) : rawStart
  const lower = Math.max(0, Math.min(rawStart, rawEnd, length))
  return Math.max(lower, Math.min(Math.max(rawStart, rawEnd), length))
}

export { dshSkillName }
