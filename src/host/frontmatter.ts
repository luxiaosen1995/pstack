export interface ParsedMarkdown {
  readonly meta: Record<string, string>
  readonly body: string
}

const FRONTMATTER_RE = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---\r?\n?/u

export function parseMarkdown(text: string): ParsedMarkdown {
  const match = FRONTMATTER_RE.exec(text)
  if (!match) return { meta: {}, body: text.replace(/^\uFEFF/u, '').trim() }
  const meta: Record<string, string> = {}
  for (const line of match[1].split(/\r?\n/u)) {
    const pair = /^([A-Za-z][\w-]*):\s*(.*)$/u.exec(line.trim())
    if (!pair) continue
    let value = pair[2].trim()
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    }
    if (value !== '') meta[pair[1]] = value
  }
  return { meta, body: text.slice(match[0].length).trim() }
}

export function serializeSkillFrontmatter(name: string, description: string): string {
  return ['---', 'name: ' + name, 'description: ' + JSON.stringify(description), 'user-invocable: true', 'disable-model-invocation: true', '---', ''].join('\n')
}
