import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { randomBytes } from 'node:crypto'
import { parseMarkdown } from '../frontmatter.ts'
import { BridgeError, isRecord, nonEmpty, type BridgeRecord } from './contracts.ts'

export const ROLE_IDS = ['poteto-agent', 'comment-sicko'] as const
export type RoleId = typeof ROLE_IDS[number]

export interface RoleDefinition {
  readonly id: RoleId
  readonly title: string
  readonly summary: string
}

export const ROLE_DEFINITIONS: readonly RoleDefinition[] = [
  { id: 'poteto-agent', title: '实现与编码', summary: '把自包含的编码任务交给 pstack 实现代理。' },
  { id: 'comment-sicko', title: '评论审查', summary: '只审查注释、抑制和需要重构的符号，不写应用代码。' },
]

export function isRoleId(value: unknown): value is RoleId {
  return value === 'poteto-agent' || value === 'comment-sicko'
}

export function roleDefinition(role: RoleId): RoleDefinition {
  const found = ROLE_DEFINITIONS.find(item => item.id === role)
  if (found === undefined) throw new BridgeError('ROLE_UNKNOWN', '未知角色：' + role)
  return found
}

export interface RoleRoute {
  readonly provider: string
  readonly model: string
  readonly reasoningEffort?: string
}

export interface RoleLoadResult {
  readonly status: 'missing' | 'ok' | 'unreadable'
  readonly path: string
  readonly roles: Readonly<Partial<Record<RoleId, RoleRoute>>>
  readonly reason?: string
}

export const ROLE_FILE_VERSION = 1
export const ROLE_RELATIVE_PATH = path.join('pstack', 'roles.json')

export function resolveDshHome(env: Readonly<Record<string, string | undefined>> = process.env, homedir: string = os.homedir()): string {
  const configured = env['DSH_HOME']?.trim()
  return configured !== undefined && configured !== '' ? configured : path.join(homedir, '.dsh')
}

export function roleFilePath(dshHome: string): string {
  return path.join(dshHome, ROLE_RELATIVE_PATH)
}

function hasCode(cause: unknown, code: string): boolean {
  return isRecord(cause) && cause.code === code
}

function parseRoute(raw: unknown, label: string): RoleRoute {
  if (!isRecord(raw)) throw new BridgeError('ROLE_FILE_INVALID', label + ' 必须是对象')
  for (const key of Object.keys(raw)) {
    if (key !== 'provider' && key !== 'model' && key !== 'reasoningEffort') throw new BridgeError('ROLE_FILE_INVALID', label + ' 含未知字段「' + key + '」')
  }
  const provider = nonEmpty(raw.provider)
  const model = nonEmpty(raw.model)
  if (provider === undefined || model === undefined) throw new BridgeError('ROLE_FILE_INVALID', label + ' 必须同时包含非空 provider 与 model')
  if (raw.reasoningEffort !== undefined && nonEmpty(raw.reasoningEffort) === undefined) throw new BridgeError('ROLE_FILE_INVALID', label + ' 的 reasoningEffort 必须是非空字符串')
  const effort = nonEmpty(raw.reasoningEffort)
  return { provider, model, ...(effort === undefined ? {} : { reasoningEffort: effort }) }
}

function parseRoleDocument(text: string, file: string): Readonly<Partial<Record<RoleId, RoleRoute>>> {
  let raw: unknown
  try { raw = JSON.parse(text) } catch { throw new BridgeError('ROLE_FILE_INVALID', '角色配置不是有效 JSON：' + file) }
  if (!isRecord(raw)) throw new BridgeError('ROLE_FILE_INVALID', '角色配置顶层必须是对象：' + file)
  for (const key of Object.keys(raw)) {
    if (key !== 'version' && key !== 'roles') throw new BridgeError('ROLE_FILE_INVALID', '角色配置含未知顶层字段「' + key + '」：' + file)
  }
  if (raw.version !== ROLE_FILE_VERSION) throw new BridgeError('ROLE_FILE_VERSION', '不支持的角色配置版本；需要 version ' + ROLE_FILE_VERSION + '：' + file)
  if (!isRecord(raw.roles)) throw new BridgeError('ROLE_FILE_INVALID', '角色配置的 roles 必须是对象：' + file)
  const roles: Partial<Record<RoleId, RoleRoute>> = {}
  for (const [key, value] of Object.entries(raw.roles)) {
    if (!isRoleId(key)) throw new BridgeError('ROLE_FILE_UNKNOWN', '角色配置含未知角色「' + key + '」；文件保留原样，请先修正或重置：' + file)
    roles[key] = parseRoute(value, '角色 ' + key)
  }
  return roles
}

export function loadRoleConfiguration(dshHome: string): RoleLoadResult {
  const file = roleFilePath(dshHome)
  let text: string
  try { text = fs.readFileSync(file, 'utf8') } catch (cause) {
    if (hasCode(cause, 'ENOENT')) return { status: 'missing', path: file, roles: {} }
    return { status: 'unreadable', path: file, roles: {}, reason: cause instanceof Error ? cause.message : String(cause) }
  }
  try {
    return { status: 'ok', path: file, roles: parseRoleDocument(text, file) }
  } catch (cause) {
    return { status: 'unreadable', path: file, roles: {}, reason: cause instanceof Error ? cause.message : String(cause) }
  }
}

export function readUsableRoles(dshHome: string): Readonly<Partial<Record<RoleId, RoleRoute>>> {
  const loaded = loadRoleConfiguration(dshHome)
  if (loaded.status === 'unreadable') throw new BridgeError('ROLE_FILE_INVALID', loaded.reason ?? '角色配置不可读：' + loaded.path)
  return loaded.roles
}

export function configuredRoleRoute(dshHome: string, role: RoleId): RoleRoute | undefined {
  return readUsableRoles(dshHome)[role]
}

function serializeRoles(roles: Readonly<Partial<Record<RoleId, RoleRoute>>>): string {
  const ordered: Record<string, RoleRoute> = {}
  for (const role of ROLE_IDS) {
    const route = roles[role]
    if (route !== undefined) ordered[role] = { provider: route.provider, model: route.model, ...(route.reasoningEffort === undefined ? {} : { reasoningEffort: route.reasoningEffort }) }
  }
  return JSON.stringify({ version: ROLE_FILE_VERSION, roles: ordered }, null, 2) + '\n'
}

function writeAtomically(file: string, text: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const temp = file + '.tmp-' + process.pid + '-' + randomBytes(6).toString('hex')
  try {
    fs.writeFileSync(temp, text, { encoding: 'utf8', flag: 'wx', mode: 0o600 })
    fs.renameSync(temp, file)
  } catch (cause) {
    try { fs.rmSync(temp, { force: true }) } catch { /* 临时文件清理失败不覆盖原始错误 */ }
    throw new BridgeError('ROLE_FILE_WRITE_FAILED', '写入角色配置失败：' + (cause instanceof Error ? cause.message : String(cause)))
  }
}

export interface RoleMutationResult {
  readonly path: string
  readonly roles: Readonly<Partial<Record<RoleId, RoleRoute>>>
}

export function saveRoleRoute(dshHome: string, role: RoleId, route: RoleRoute): RoleMutationResult {
  const loaded = loadRoleConfiguration(dshHome)
  if (loaded.status === 'unreadable') throw new BridgeError('ROLE_FILE_INVALID', '现有角色配置损坏，未覆盖原文件：' + (loaded.reason ?? loaded.path))
  const next: Partial<Record<RoleId, RoleRoute>> = { ...loaded.roles, [role]: route }
  writeAtomically(loaded.path, serializeRoles(next))
  return { path: loaded.path, roles: next }
}

export function resetRoleRoutes(dshHome: string, role: RoleId | undefined): RoleMutationResult {
  const loaded = loadRoleConfiguration(dshHome)
  if (loaded.status === 'unreadable') throw new BridgeError('ROLE_FILE_INVALID', '现有角色配置损坏，未覆盖原文件：' + (loaded.reason ?? loaded.path))
  const next: Partial<Record<RoleId, RoleRoute>> = { ...loaded.roles }
  if (role === undefined) {
    for (const id of ROLE_IDS) delete next[id]
  } else {
    delete next[role]
  }
  if (loaded.status === 'missing' && Object.keys(next).length === 0) return { path: loaded.path, roles: next }
  writeAtomically(loaded.path, serializeRoles(next))
  return { path: loaded.path, roles: next }
}

const POTETO_BRIEF = [
  '你是 poteto-agent，父代理为自包含的编码或辅助任务派生的实现角色。',
  '按父任务给出的边界完成工作：先读实际文件、保留既有契约、做最小充分改动、用真实命令验证，并如实报告未完成项。',
  '这个角色本身不授权自动读取技能、修改配置或扩大写域。只有父任务明确指向某个运行时技能文件或要求使用某工具时，才读取或调用它。',
  '不要自行派发同角色子代理；需要进一步委派时向父代理说明。',
].join('\n')

function commentBrief(runtimeRoot: string): string {
  const file = path.join(runtimeRoot, 'agents', 'comment-sicko.md')
  let text: string
  try { text = fs.readFileSync(file, 'utf8') } catch (cause) {
    throw new BridgeError('ROLE_INSTRUCTIONS_MISSING', '找不到 comment-sicko 角色说明：' + file + '（' + (cause instanceof Error ? cause.message : String(cause)) + '）')
  }
  const body = parseMarkdown(text).body.trim()
  if (body === '') throw new BridgeError('ROLE_INSTRUCTIONS_INVALID', 'comment-sicko 角色说明正文为空：' + file)
  return [
    body,
    '',
    '—— DSH 委托边界 ——',
    '此角色只按父任务给出的范围工作；不自行派发代理、不写应用代码、不改配置或提交。角色说明里提到其他技能时，只有父任务明确要求且当前会话确实提供该能力才调用，不自动加载 pstack 技能。',
  ].join('\n')
}

export function roleBrief(role: RoleId, runtimeRoot: string): string {
  roleDefinition(role)
  return role === 'poteto-agent' ? POTETO_BRIEF : commentBrief(runtimeRoot)
}

export function composeChildPrompt(role: RoleId | 'general', task: string, runtimeRoot: string): string {
  const trimmed = task.trim()
  if (role === 'general') return trimmed
  return [
    '## 角色职责（pstack 适配）',
    '',
    roleBrief(role, runtimeRoot),
    '',
    '## 父代理交付的任务',
    '',
    trimmed,
  ].join('\n')
}

export const ROLES_OUTPUT_SCHEMA: BridgeRecord = {
  type: 'object', additionalProperties: false, required: ['ok'],
  properties: {
    ok: { type: 'boolean' },
    action: { type: 'string' },
    path: { type: 'string' },
    roles: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        properties: {
          id: { type: 'string' }, title: { type: 'string' }, summary: { type: 'string' }, configured: { type: 'boolean' },
          route: {
            type: 'object', additionalProperties: false,
            properties: { provider: { type: 'string' }, model: { type: 'string' }, reasoningEffort: { type: 'string' } },
            required: ['provider', 'model'],
          },
        },
        required: ['id', 'title', 'summary', 'configured'],
      },
    },
    error: { type: 'object', properties: { code: { type: 'string' }, message: { type: 'string' } }, required: ['code', 'message'] },
  },
}
