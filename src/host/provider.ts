import fs from 'node:fs'
import path from 'node:path'
import { ADAPTER_VERSION } from './adapter.ts'
import { parseMarkdown } from './frontmatter.ts'
import { RUNTIME_MANIFEST, RUNTIME_SCHEMA_VERSION, type RuntimeManifest, type RuntimeManifestSkill } from './generator.ts'

export const PROVIDER_NAME = 'pstack'
export const PSTACK_SKILL_SOURCE = 'pstack'
export const PSTACK_SKILL_RANK = 650

export interface LoggerLike { warn?: (...args: unknown[]) => void; info?: (...args: unknown[]) => void; error?: (...args: unknown[]) => void }
export interface LookupOptions { readonly signal?: AbortSignal; readonly cwd?: string; readonly host?: unknown }
interface SkillInvocationPolicy { readonly modelInvocable: boolean; readonly userInvocable: boolean }
interface SkillResourceBase { readonly kind: 'directory'; readonly path: string }

export interface PstackSkillCandidate {
  readonly name: string
  readonly description: string
  readonly invocation: SkillInvocationPolicy
  readonly provider: string
  readonly source: string
  readonly rank: number
  readonly locator: string
  readonly path: string
  readonly resourceBase: SkillResourceBase
  readonly metadata: Readonly<Record<string, unknown>>
}

export interface PstackSkillDefinition {
  readonly name: string
  readonly description: string
  readonly invocation: SkillInvocationPolicy
  readonly provider: string
  readonly source: string
  readonly path: string
  readonly resourceBase: SkillResourceBase
  readonly metadata: Readonly<Record<string, unknown>>
  readonly content: string
}

export interface PstackSkillProvider {
  readonly name: typeof PROVIDER_NAME
  list(options?: LookupOptions): Promise<PstackSkillCandidate[]>
  get(candidate: unknown, options?: LookupOptions): Promise<PstackSkillDefinition | undefined>
  attachControl(control: unknown): boolean
  readonly stats: { readonly listCalls: number; readonly getCalls: number }
  dispose(): void
}

export interface PstackProviderOptions { readonly runtimeRoot: string; readonly logger?: LoggerLike }

const INVOCATION: SkillInvocationPolicy = Object.freeze({ modelInvocable: false, userInvocable: true })

function abortError(): Error {
  const error = new Error('pstack 技能查找已取消')
  error.name = 'AbortError'
  return error
}

function readManifest(runtimeRoot: string): RuntimeManifest {
  const file = path.join(runtimeRoot, RUNTIME_MANIFEST)
  let manifest: RuntimeManifest
  try {
    manifest = JSON.parse(fs.readFileSync(file, 'utf8')) as RuntimeManifest
  } catch (cause) {
    throw new Error(`pstack 运行时清单不可用：${file}（${cause instanceof Error ? cause.message : String(cause)}）`)
  }
  if (manifest.generator !== 'dsh-pstack' || manifest.schemaVersion !== RUNTIME_SCHEMA_VERSION || manifest.adapterVersion !== ADAPTER_VERSION) {
    throw new Error('pstack 运行时副本版本不匹配，请重新构建插件')
  }
  if (!Array.isArray(manifest.skills) || manifest.skills.length === 0) throw new Error('pstack 运行时清单没有技能')
  const seen = new Set<string>()
  for (const skill of manifest.skills) {
    if (seen.has(skill.dshName) || seen.has(skill.id)) throw new Error('pstack 运行时清单存在重复技能：' + skill.id)
    seen.add(skill.dshName); seen.add(skill.id)
    if (!/^pstack-[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(skill.dshName)) throw new Error('pstack 运行时技能名不合法：' + skill.dshName)
    if (!skill.title || !skill.summary || !skill.file || !skill.directory) throw new Error('pstack 运行时元数据不完整：' + skill.id)
  }
  return manifest
}

function candidateOf(skill: RuntimeManifestSkill, runtimeRoot: string): PstackSkillCandidate {
  const absoluteDirectory = path.resolve(runtimeRoot, skill.directory)
  return {
    name: skill.dshName,
    description: skill.title + '：' + skill.summary,
    invocation: INVOCATION,
    provider: PROVIDER_NAME,
    source: PSTACK_SKILL_SOURCE,
    rank: PSTACK_SKILL_RANK,
    locator: skill.id,
    path: path.join(absoluteDirectory, 'SKILL.md'),
    resourceBase: { kind: 'directory', path: absoluteDirectory },
    metadata: { id: skill.id, title: skill.title, group: skill.group, keywords: [...skill.keywords], dependencies: [...skill.dependencies], ...(skill.externalTools ? { externalTools: skill.externalTools } : {}), ...(skill.note ? { note: skill.note } : {}) },
  }
}

export function createPstackProvider(options: PstackProviderOptions): PstackSkillProvider {
  const runtimeRoot = path.resolve(options.runtimeRoot)
  const manifest = readManifest(runtimeRoot)
  const skills = new Map(manifest.skills.map(skill => [skill.dshName, candidateOf(skill, runtimeRoot)]))
  const byId = new Map(manifest.skills.map(skill => [skill.id, skill.dshName]))
  let disposed = false
  let listCalls = 0
  let getCalls = 0
  let control: { invalidate?: () => void; signal?: AbortSignal } | null = null

  const provider: PstackSkillProvider = {
    name: PROVIDER_NAME,
    stats: {
      get listCalls() { return listCalls },
      get getCalls() { return getCalls },
    },
    async list(lookup) {
      if (lookup?.signal?.aborted) throw abortError()
      listCalls += 1
      if (disposed) return []
      // list 只读已加载的清单，绝不读取任何 SKILL.md 正文。
      return [...skills.values()]
    },
    async get(input, lookup) {
      if (lookup?.signal?.aborted) throw abortError()
      if (disposed) return undefined
      const candidate = input as Partial<PstackSkillCandidate> | undefined
      const id = typeof candidate?.locator === 'string' ? candidate.locator : undefined
      const name = id ? byId.get(id) : (typeof candidate?.name === 'string' ? candidate.name : undefined)
      const resolved = name ? skills.get(name) : undefined
      if (!resolved) return undefined
      getCalls += 1
      try {
        const raw = await fs.promises.readFile(resolved.path, 'utf8')
        const parsed = parseMarkdown(raw)
        if (parsed.meta.name !== resolved.name || parsed.body === '') {
          options.logger?.warn?.(`[pstack] 运行时技能 ${resolved.name} 的 frontmatter 或正文无效，已拒绝加载`)
          return undefined
        }
        return {
          name: resolved.name,
          description: resolved.description,
          invocation: INVOCATION,
          provider: PROVIDER_NAME,
          source: PSTACK_SKILL_SOURCE,
          path: resolved.path,
          resourceBase: resolved.resourceBase,
          metadata: resolved.metadata,
          content: parsed.body,
        }
      } catch (cause) {
        options.logger?.warn?.(`[pstack] 无法读取运行时技能 ${resolved.name}：${cause instanceof Error ? cause.message : String(cause)}`)
        return undefined
      }
    },
    attachControl(value) {
      control = value && typeof value === 'object' ? value as { invalidate?: () => void; signal?: AbortSignal } : null
      return Boolean(control && typeof control.invalidate === 'function')
    },
    dispose() { disposed = true; control = null },
  }
  return provider
}
