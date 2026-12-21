export const SKILL_GROUPS = [
  { id: 'start', label: '开始与协作' },
  { id: 'understand', label: '理解与复盘' },
  { id: 'build', label: '设计与实施' },
  { id: 'review', label: '评审与写作' },
  { id: 'verify', label: '验证与维护' },
  { id: 'principles', label: '工作原则' },
] as const

export type SkillGroupId = (typeof SKILL_GROUPS)[number]['id']
export type SkillGroupFilter = SkillGroupId | 'all'

export interface SkillCatalogEntry {
  /** 源仓库中的稳定 id。 */
  readonly id: string
  /** 菜单里的中文名。 */
  readonly title: string
  /** 菜单里的一句话用途。 */
  readonly summary: string
  readonly group: SkillGroupId
  /** 中文别名、近义词和英文检索词；id 本身也会参与搜索。 */
  readonly keywords: readonly string[]
  /** 正文明确要求运行时可以继续读取的直接联动技能。 */
  readonly dependencies: readonly string[]
  /** 技能正文明确需要、但插件未内置的外部工具或服务；菜单用红色小字提醒。 */
  readonly externalTools?: string
  /** 需要用户知道的外部条件。 */
  readonly note?: string
}

export const SKILL_NAME_PREFIX = 'pstack-'
export const SKILL_TOKEN_PREFIX = '/pstack-'

export function dshSkillName(id: string): string {
  return SKILL_NAME_PREFIX + id
}

export function skillToken(id: string): string {
  return SKILL_TOKEN_PREFIX + id
}
