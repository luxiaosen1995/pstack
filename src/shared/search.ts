import type { SkillCatalogEntry, SkillGroupFilter } from './types.ts'

function normalize(value: string): string {
  return value.normalize('NFKC').trim().toLocaleLowerCase()
}

interface IndexedSkill {
  readonly entry: SkillCatalogEntry
  readonly index: number
  readonly id: string
  readonly title: string
  readonly haystack: readonly string[]
}

const indexCache = new WeakMap<readonly SkillCatalogEntry[], readonly IndexedSkill[]>()

/** 目录是不可变的：只归一化一次，之后每次按键只做字符串匹配。 */
function indexedSkills(entries: readonly SkillCatalogEntry[]): readonly IndexedSkill[] {
  const cached = indexCache.get(entries)
  if (cached) return cached
  const indexed = entries.map((entry, index): IndexedSkill => {
    const id = entry.id.toLocaleLowerCase()
    const title = normalize(entry.title)
    const fields = [entry.id, entry.title, entry.summary, ...entry.keywords, entry.externalTools ?? ''].map(normalize)
    // 中文标题里的排版空格不应阻止“去掉ai腔”这类连写搜索。
    const compactFields = fields.map(field => field.replace(/\s+/gu, ''))
    // 把同一个条目的所有字段连起来，让“架构设计”这样的连写也能跨关键词命中。
    const haystack = [...fields, ...compactFields, compactFields.join('')]
    return { entry, index, id, title, haystack }
  })
  indexCache.set(entries, indexed)
  return indexed
}

function score(skill: IndexedSkill, normalized: string): number {
  if (normalized === skill.id || normalized === skill.title) return 0
  if (skill.title.startsWith(normalized)) return 1
  if (skill.id.startsWith(normalized)) return 2
  if (skill.title.includes(normalized)) return 3
  return 4
}

/**
 * 搜索中文标题、中文说明、关键词、外部工具提醒和英文 id；空格分隔的每个词都必须命中。
 * 分组过滤先于搜索，结果按命中位置排序，同分保持目录顺序。
 */
export function searchSkills(
  entries: readonly SkillCatalogEntry[],
  query: string,
  group: SkillGroupFilter = 'all',
): SkillCatalogEntry[] {
  const normalizedQuery = normalize(query)
  const tokens = normalizedQuery === '' ? [] : normalizedQuery.split(/\s+/u)
  const matched: { entry: SkillCatalogEntry; index: number; rank: number }[] = []
  for (const skill of indexedSkills(entries)) {
    const { entry, index } = skill
    if (group !== 'all' && entry.group !== group) continue
    if (tokens.length === 0) {
      matched.push({ entry, index, rank: 0 })
      continue
    }
    if (!tokens.every(token => skill.haystack.some(field => field.includes(token)))) continue
    matched.push({ entry, index, rank: score(skill, normalizedQuery) })
  }
  return matched
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map(item => item.entry)
}
