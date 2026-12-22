import { parseMarkdown } from './frontmatter.ts'

/** 悬停预览只带正文开头；完整技能与资源文件永不进入客户端包。 */
export const PREVIEW_MAX_CHARS = 700

function stripInline(line: string): string {
  return line
    .replace(/!\[([^\]]*)\]\([^)]*\)/gu, (_all, alt: unknown) => typeof alt === 'string' && alt.trim() !== '' ? '［图：' + alt.trim() + '］' : '［图］')
    .replace(/\[([^\]]+)\]\([^)]*\)/gu, '$1')
    .replace(/`([^`]+)`/gu, '$1')
    .replace(/(\*\*|__)(.+?)\1/gu, '$2')
    .replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/gu, '$1')
    .replace(/~~(.+?)~~/gu, '$1')
}

/** 去 frontmatter、Markdown 装饰与多余空行，保留可读的正文摘录。 */
export function buildSkillPreview(original: string, maxChars: number = PREVIEW_MAX_CHARS): string {
  const limit = Number.isFinite(maxChars) ? Math.max(1, Math.floor(maxChars)) : PREVIEW_MAX_CHARS
  const body = parseMarkdown(original).body.replace(/\r\n?/gu, '\n')
  const out: string[] = []
  let fenced = false
  for (const rawLine of body.split('\n')) {
    const line = rawLine.trimEnd()
    if (/^\s*(?:```|~~~)/u.test(line)) { fenced = !fenced; continue }
    let clean = line
    if (!fenced) {
      if (/^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/u.test(clean)) continue
      clean = clean.replace(/^\s{0,3}#{1,6}\s+/u, '').replace(/^\s{0,3}>\s?/u, '')
      clean = stripInline(clean).replace(/\t/gu, '  ')
    }
    out.push(clean)
  }
  const text = out.join('\n').replace(/\n[ \t]*\n(?:[ \t]*\n)+/gu, '\n\n').trim()
  const chars = Array.from(text)
  if (chars.length <= limit) return text
  return chars.slice(0, Math.max(0, limit - 1)).join('').trimEnd() + '…'
}
