import { SKILL_GROUPS, type SkillCatalogEntry, type SkillGroupId } from '../shared/types.ts'

export interface RuntimeManifestSkill {
  readonly id: string
  readonly dshName: string
  readonly title: string
  readonly summary: string
  readonly group: SkillGroupId
  readonly keywords: readonly string[]
  readonly dependencies: readonly string[]
  readonly externalTools?: string
  readonly note?: string
  readonly file: string
  readonly directory: string
}

export interface RuntimeManifest {
  readonly schemaVersion: number
  readonly generator: 'dsh-pstack'
  readonly adapterVersion: number
  readonly sourceDigest: string
  readonly skills: readonly RuntimeManifestSkill[]
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function text(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim() === '') throw new Error('运行时字段缺失或不是非空字符串：' + field)
  return value
}

function optionalText(value: unknown, field: string): string | undefined {
  if (value === undefined) return undefined
  return text(value, field)
}

function strings(value: unknown, field: string): readonly string[] {
  if (!Array.isArray(value) || value.some(item => typeof item !== 'string')) throw new Error('运行时字段不是字符串数组：' + field)
  const out: string[] = []
  for (const item of value) if (typeof item === 'string') out.push(item)
  return out
}

function group(value: unknown, field: string): SkillGroupId {
  if (typeof value !== 'string') throw new Error('运行时字段不是分组：' + field)
  for (const item of SKILL_GROUPS) if (item.id === value) return item.id
  throw new Error('运行时字段不是已知分组：' + field)
}

function parsedObject(raw: string, label: string): Record<string, unknown> {
  const value: unknown = JSON.parse(raw)
  if (!record(value)) throw new Error(label + ' 顶层必须是对象')
  return value
}

export function parseSkillCatalog(raw: string): readonly SkillCatalogEntry[] {
  const value: unknown = JSON.parse(raw)
  if (!Array.isArray(value)) throw new Error('技能目录必须是数组')
  const out: SkillCatalogEntry[] = []
  for (const item of value) {
    if (!record(item)) throw new Error('技能目录条目必须是对象')
    const id = text(item.id, 'id')
    const externalTools = optionalText(item.externalTools, id + '.externalTools')
    const note = optionalText(item.note, id + '.note')
    out.push({
      id, title: text(item.title, id + '.title'), summary: text(item.summary, id + '.summary'), group: group(item.group, id + '.group'),
      keywords: strings(item.keywords, id + '.keywords'), dependencies: strings(item.dependencies, id + '.dependencies'),
      ...(externalTools === undefined ? {} : { externalTools }),
      ...(note === undefined ? {} : { note }),
    })
  }
  return out
}

export function parseRuntimeManifest(raw: string): RuntimeManifest {
  const value = parsedObject(raw, '运行时清单')
  if (typeof value.schemaVersion !== 'number' || typeof value.adapterVersion !== 'number') throw new Error('运行时清单版本字段必须是数字')
  if (value.generator !== 'dsh-pstack') throw new Error('运行时清单不是由 dsh-pstack 生成')
  const sourceDigest = text(value.sourceDigest, 'sourceDigest')
  if (!Array.isArray(value.skills)) throw new Error('运行时清单 skills 必须是数组')
  const skills: RuntimeManifestSkill[] = []
  for (const item of value.skills) {
    if (!record(item)) throw new Error('运行时技能条目必须是对象')
    const id = text(item.id, 'skill.id')
    const externalTools = optionalText(item.externalTools, id + '.externalTools')
    const note = optionalText(item.note, id + '.note')
    skills.push({
      id, dshName: text(item.dshName, id + '.dshName'), title: text(item.title, id + '.title'), summary: text(item.summary, id + '.summary'),
      group: group(item.group, id + '.group'), keywords: strings(item.keywords, id + '.keywords'), dependencies: strings(item.dependencies, id + '.dependencies'),
      file: text(item.file, id + '.file'), directory: text(item.directory, id + '.directory'),
      ...(externalTools === undefined ? {} : { externalTools }),
      ...(note === undefined ? {} : { note }),
    })
  }
  return { schemaVersion: value.schemaVersion, generator: 'dsh-pstack', adapterVersion: value.adapterVersion, sourceDigest, skills }
}
