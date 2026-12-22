/** 自定义组合的纯数据层：校验、不可变 CRUD、本地存储读写。 */

export const COMBO_STORAGE_KEY = 'dsh-pstack:skill-combos:v1'
export const COMBO_SCHEMA_VERSION = 1
export const MAX_COMBO_NAME_CHARS = 32
export const MAX_COMBOS = 50

export interface SkillCombo {
  readonly id: string
  readonly name: string
  readonly skillIds: readonly string[]
}

export interface ComboStore {
  readonly version: typeof COMBO_SCHEMA_VERSION
  readonly combos: readonly SkillCombo[]
}

export type ComboErrorCode = 'name-empty' | 'name-too-long' | 'name-duplicate' | 'no-members' | 'invalid-member' | 'too-many' | 'combo-not-found' | 'invalid-id'

export interface ComboFailure {
  readonly ok: false
  readonly code: ComboErrorCode
  readonly message: string
}

export interface ComboSuccess<T> {
  readonly ok: true
  readonly value: T
}

export type ComboResult<T> = ComboSuccess<T> | ComboFailure

export interface ComboParseResult {
  readonly store: ComboStore
  readonly issues: readonly string[]
}

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export interface ComboLoadResult extends ComboParseResult {
  readonly writable: boolean
}

const emptyStore = (): ComboStore => ({ version: COMBO_SCHEMA_VERSION, combos: [] })

function fail(code: ComboErrorCode, message: string): ComboFailure {
  return { ok: false, code, message }
}

export function comboErrorMessage(code: ComboErrorCode): string {
  switch (code) {
    case 'name-empty': return '组合名称不能为空。'
    case 'name-too-long': return '组合名称最多 ' + MAX_COMBO_NAME_CHARS + ' 个字符。'
    case 'name-duplicate': return '已经有同名组合，请换一个名称。'
    case 'no-members': return '一个组合至少要勾选一个技能。'
    case 'invalid-member': return '组合只能包含当前目录里的技能。'
    case 'too-many': return '最多保存 ' + MAX_COMBOS + ' 个自定义组合。'
    case 'combo-not-found': return '这个组合已经不存在，请重新打开菜单。'
    case 'invalid-id': return '组合标识无效。'
  }
}

/** 去首尾空白并把所有连续空白合成一个空格；按 Unicode 码点计长度。 */
export function normalizeComboName(raw: string): string {
  return raw.trim().replace(/\s+/gu, ' ')
}

function nameKey(name: string): string {
  return name.toLowerCase()
}

function validateName(store: ComboStore, raw: string, exceptId?: string): ComboResult<string> {
  const name = normalizeComboName(raw)
  if (name === '') return fail('name-empty', comboErrorMessage('name-empty'))
  if (Array.from(name).length > MAX_COMBO_NAME_CHARS) return fail('name-too-long', comboErrorMessage('name-too-long'))
  const key = nameKey(name)
  if (store.combos.some(combo => combo.id !== exceptId && nameKey(combo.name) === key)) return fail('name-duplicate', comboErrorMessage('name-duplicate'))
  return { ok: true, value: name }
}

function uniqueMembers(ids: readonly string[], known: ReadonlySet<string>): string[] | undefined {
  const out: string[] = []
  for (const id of ids) {
    if (!known.has(id)) return undefined
    if (!out.includes(id)) out.push(id)
  }
  return out
}

function isComboRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** 容错解析：坏 JSON/版本降级为空，坏条目跳过并报告；未知成员剔除但保留组合外壳。 */
export function parseComboStore(raw: string | null, catalogIds: readonly string[]): ComboParseResult {
  if (raw === null) return { store: emptyStore(), issues: [] }
  const known = new Set(catalogIds)
  let value: unknown
  try { value = JSON.parse(raw) } catch { return { store: emptyStore(), issues: ['本地自定义组合数据不是有效 JSON，本次按空列表处理。'] } }
  if (!isComboRecord(value)) return { store: emptyStore(), issues: ['本地自定义组合数据格式无效，本次按空列表处理。'] }
  if (value.version !== COMBO_SCHEMA_VERSION) return { store: emptyStore(), issues: ['本地自定义组合数据版本不受支持，本次按空列表处理。'] }
  if (!Array.isArray(value.combos)) return { store: emptyStore(), issues: ['本地自定义组合列表格式无效，本次按空列表处理。'] }
  const issues: string[] = []
  const combos: SkillCombo[] = []
  const ids = new Set<string>()
  const names = new Set<string>()
  for (const rawCombo of value.combos) {
    if (combos.length >= MAX_COMBOS) { issues.push('自定义组合超过 ' + MAX_COMBOS + ' 个，超出部分本次未加载。'); break }
    if (!isComboRecord(rawCombo) || typeof rawCombo.id !== 'string' || rawCombo.id.trim() === '' || typeof rawCombo.name !== 'string' || !Array.isArray(rawCombo.skillIds)) {
      issues.push('有一条自定义组合格式无效，已跳过。')
      continue
    }
    const id = rawCombo.id.trim()
    const name = normalizeComboName(rawCombo.name)
    if (ids.has(id) || name === '' || Array.from(name).length > MAX_COMBO_NAME_CHARS || names.has(nameKey(name))) {
      issues.push('有一条自定义组合的标识或名称无效或重复，已跳过。')
      continue
    }
    const skillIds: string[] = []
    let dropped = false
    for (const member of rawCombo.skillIds) {
      if (typeof member !== 'string') { dropped = true; continue }
      if (!known.has(member)) { dropped = true; continue }
      if (skillIds.includes(member)) { dropped = true; continue }
      skillIds.push(member)
    }
    if (dropped) issues.push('组合「' + name + '」有失效或重复的成员，已从本次显示中剔除；保存该组合时会写回清理结果。')
    ids.add(id); names.add(nameKey(name))
    combos.push({ id, name, skillIds })
  }
  return { store: { version: COMBO_SCHEMA_VERSION, combos }, issues }
}

export function serializeComboStore(store: ComboStore): string {
  return JSON.stringify({ version: COMBO_SCHEMA_VERSION, combos: store.combos }, null, 2) + '\n'
}

/** 浏览器存储可被策略拒绝；任何读取错误都降级为只读内存空表。 */
export function loadComboStore(storage: StorageLike | null, catalogIds: readonly string[]): ComboLoadResult {
  if (storage === null) return { store: emptyStore(), issues: ['浏览器不允许访问本地存储，本次自定义组合只在当前页面有效。'], writable: false }
  let raw: string | null
  try { raw = storage.getItem(COMBO_STORAGE_KEY) } catch { return { store: emptyStore(), issues: ['读取本地自定义组合失败，本次按空列表处理。'], writable: false } }
  const parsed = parseComboStore(raw, catalogIds)
  return { ...parsed, writable: true }
}

export function saveComboStore(storage: StorageLike | null, store: ComboStore): { readonly ok: true } | ComboFailure {
  if (storage === null) return fail('invalid-id', '浏览器不允许访问本地存储，无法保存自定义组合。')
  try { storage.setItem(COMBO_STORAGE_KEY, serializeComboStore(store)); return { ok: true } } catch {
    return fail('invalid-id', '保存自定义组合失败：本地存储不可写或空间不足，原内容未改变。')
  }
}

export function createComboId(existing: readonly SkillCombo[]): string {
  const taken = new Set(existing.map(combo => combo.id))
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const cryptoValue = globalThis.crypto
    const random = cryptoValue !== undefined && typeof cryptoValue.randomUUID === 'function'
      ? cryptoValue.randomUUID()
      : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10) + '-' + attempt
    const id = 'combo-' + random
    if (!taken.has(id)) return id
  }
  return 'combo-' + Date.now().toString(36) + '-' + existing.length
}

export function createCombo(store: ComboStore, rawName: string, rawMembers: readonly string[], catalogIds: readonly string[], id: string = createComboId(store.combos)): ComboResult<{ readonly store: ComboStore; readonly combo: SkillCombo }> {
  if (store.combos.length >= MAX_COMBOS) return fail('too-many', comboErrorMessage('too-many'))
  const name = validateName(store, rawName)
  if (!name.ok) return name
  const members = uniqueMembers(rawMembers, new Set(catalogIds))
  if (members === undefined) return fail('invalid-member', comboErrorMessage('invalid-member'))
  if (members.length === 0) return fail('no-members', comboErrorMessage('no-members'))
  const trimmedId = id.trim()
  if (trimmedId === '' || store.combos.some(combo => combo.id === trimmedId)) return fail('invalid-id', comboErrorMessage('invalid-id'))
  const combo: SkillCombo = { id: trimmedId, name: name.value, skillIds: members }
  return { ok: true, value: { store: { version: COMBO_SCHEMA_VERSION, combos: [...store.combos, combo] }, combo } }
}

function replaceCombo(store: ComboStore, id: string, next: (combo: SkillCombo) => SkillCombo): ComboStore | undefined {
  let found = false
  const combos = store.combos.map(combo => {
    if (combo.id !== id) return combo
    found = true
    return next(combo)
  })
  return found ? { version: COMBO_SCHEMA_VERSION, combos } : undefined
}

export function renameCombo(store: ComboStore, id: string, rawName: string): ComboResult<{ readonly store: ComboStore; readonly combo: SkillCombo }> {
  const existing = store.combos.find(combo => combo.id === id)
  if (existing === undefined) return fail('combo-not-found', comboErrorMessage('combo-not-found'))
  const name = validateName(store, rawName, id)
  if (!name.ok) return name
  const combo: SkillCombo = name.value === existing.name ? existing : { ...existing, name: name.value }
  const next = replaceCombo(store, id, () => combo)
  if (next === undefined) return fail('combo-not-found', comboErrorMessage('combo-not-found'))
  return { ok: true, value: { store: next, combo } }
}

export function setComboMembers(store: ComboStore, id: string, rawMembers: readonly string[], catalogIds: readonly string[]): ComboResult<{ readonly store: ComboStore; readonly combo: SkillCombo }> {
  const existing = store.combos.find(combo => combo.id === id)
  if (existing === undefined) return fail('combo-not-found', comboErrorMessage('combo-not-found'))
  const members = uniqueMembers(rawMembers, new Set(catalogIds))
  if (members === undefined) return fail('invalid-member', comboErrorMessage('invalid-member'))
  if (members.length === 0) return fail('no-members', comboErrorMessage('no-members'))
  const combo: SkillCombo = { ...existing, skillIds: members }
  const next = replaceCombo(store, id, () => combo)
  if (next === undefined) return fail('combo-not-found', comboErrorMessage('combo-not-found'))
  return { ok: true, value: { store: next, combo } }
}

export function deleteCombo(store: ComboStore, id: string): ComboResult<{ readonly store: ComboStore; readonly removed: SkillCombo }> {
  const removed = store.combos.find(combo => combo.id === id)
  if (removed === undefined) return fail('combo-not-found', comboErrorMessage('combo-not-found'))
  return { ok: true, value: { store: { version: COMBO_SCHEMA_VERSION, combos: store.combos.filter(combo => combo.id !== id) }, removed } }
}
