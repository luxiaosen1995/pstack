import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

export type StatementCategory = 'D' | 'M' | 'J'

export interface TextStatement {
  readonly id: string
  readonly file: string
  readonly line: number
  readonly endLine: number
  readonly kind: 'prose' | 'frontmatter-description' | 'example'
  readonly text: string
  readonly sha256: string
  category?: StatementCategory
  evidence?: string
  status?: string
}

export interface TextFileRecord {
  readonly path: string
  readonly kind: 'markdown' | 'prompt-config' | 'prompt-constant'
  readonly bytes: number
  readonly lines: number
  readonly sha256: string
  readonly generated: boolean
  readonly structuralOnly?: boolean
  readonly canonicalOf?: string
  readonly statements: readonly TextStatement[]
}

export interface TextInventory {
  readonly formatVersion: 1
  readonly scope: string
  readonly totals: { files: number; markdownFiles: number; markdownBytes: number; configFiles: number; statements: number }
  readonly files: readonly TextFileRecord[]
}

function sha(text: string | Buffer): string { return crypto.createHash('sha256').update(text).digest('hex') }

function walk(dir: string, base = dir): string[] {
  if (!fs.existsSync(dir)) return []
  const files: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) files.push(...walk(full, base))
    else if (entry.isFile()) files.push(path.relative(base, full).split(path.sep).join('/'))
  }
  return files
}

function splitSentences(text: string): string[] {
  const pieces = text.split(/(?<=[。！？；!?;])/u)
  return pieces.flatMap(piece => {
    // English periods only delimit when followed by a capital letter; paths and version numbers remain intact.
    const parts = piece.split(/(?<=\.)\s+(?=[A-Z])/u)
    return parts
  }).map(piece => piece.trim()).filter(Boolean)
}

export function markdownStatements(file: string, raw: string, startId: number): TextStatement[] {
  const lines = raw.replace(/^\uFEFF/u, '').split(/\r?\n/u)
  const out: TextStatement[] = []
  let next = startId
  const push = (line: number, endLine: number, kind: TextStatement['kind'], text: string) => {
    const cleaned = text.trim()
    if (!cleaned) return
    const id = 'AT-' + String(next++).padStart(6, '0')
    out.push({ id, file, line, endLine, kind, text: cleaned, sha256: sha(cleaned) })
  }
  let i = 0
  if (lines[0]?.trim() === '---') {
    i = 1
    let description = false
    for (; i < lines.length; i += 1) {
      const line = lines[i] ?? ''
      if (line.trim() === '---') { i += 1; break }
      const key = /^([A-Za-z][\w-]*):\s*(.*)$/u.exec(line)
      if (key) {
        description = key[1] === 'description'
        if (description && key[2].trim() && !/^[>|][-+]?$/u.test(key[2].trim())) push(i + 1, i + 1, 'frontmatter-description', key[2])
        continue
      }
      if (description && line.trim()) push(i + 1, i + 1, 'frontmatter-description', line)
    }
  }
  while (i < lines.length) {
    const line = lines[i] ?? ''
    const trim = line.trim()
    if (trim.startsWith('```') || trim.startsWith('~~~')) {
      const marker = trim.slice(0, 3)
      const start = i
      const block: string[] = [line]
      i += 1
      while (i < lines.length) {
        const item = lines[i] ?? ''
        block.push(item)
        i += 1
        if (item.trim().startsWith(marker)) break
      }
      push(start + 1, i, 'example', block.join('\n').trim())
      continue
    }
    i += 1
    if (!trim) continue
    if (/^#{1,6}\s/u.test(trim)) continue
    if (/^[-*_]{3,}$/u.test(trim)) continue
    if (/^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?$/u.test(trim)) continue
    if (/^<!--[\s\S]*-->$/u.test(trim)) continue
    if (/^!?\[[^\]]*\]\([^)]*\)$/u.test(trim)) continue
    if (/^<\/?[A-Za-z][^>]*>$/.test(trim)) continue
    // Markdown list markers, blockquote markers and table pipes are presentation, not part of the assertion.
    let body = trim.replace(/^>+\s*/u, '').replace(/^(?:[-*+]|\d+[.)])\s+/u, '')
    if (body.startsWith('|')) {
      const cells = body.split('|').map(cell => cell.trim()).filter(Boolean)
      body = cells.join(' · ')
    }
    body = body.replace(/\*\*|__|`/gu, '')
    for (const piece of splitSentences(body)) push(i, i, 'prose', piece)
  }
  return out
}

function yamlStatements(file: string, raw: string, startId: number): TextStatement[] {
  const lines = raw.split(/\r?\n/u)
  const out: TextStatement[] = []
  let next = startId
  lines.forEach((line, index) => {
    const trim = line.trim()
    if (!trim) return
    if (trim.startsWith('#')) {
      if (file.includes('/agents/openai.yaml') && /由 mirror-assets|请勿编辑|agent|generated/u.test(trim)) return
      const text = trim.replace(/^#+\s*/u, '')
      if (text.trim()) out.push({ id: 'AT-' + String(next++).padStart(6, '0'), file, line: index + 1, endLine: index + 1, kind: 'prose', text, sha256: sha(text) })
      return
    }
    const key = /^([A-Za-z_][\w.-]*):\s*(.*)$/u.exec(trim)
    if (!key) return
    const value = key[2].trim()
    if (!value || /^[>|][-+]?$/u.test(value)) return
    // Generated policy flags, paths, ids, numbers and URLs are structured configuration, not natural-language instructions.
    if (/^(true|false|null|\d+|\[[^\]]*\]|\{[^}]*\})$/u.test(value)) return
    if (/^[./\w-]+\/?.md$/u.test(value) || /^https?:\/\//u.test(value)) return
    if (file.includes('/agents/openai.yaml')) return
    const cleaned = value.replace(/^['"]|['"]$/gu, '')
    if (cleaned.trim()) out.push({ id: 'AT-' + String(next++).padStart(6, '0'), file, line: index + 1, endLine: index + 1, kind: 'prose', text: cleaned, sha256: sha(cleaned) })
  })
  return out
}

const ROOT_MARKDOWN = ['README.md', 'LOCALIZATION.md', 'MIRROR.md', 'SYNC-LOG.md']

function canonicalFor(paths: readonly string[], rel: string, hash: string): string | undefined {
  void paths; void hash
  // The root agent prompt is canonical. The skill-relative reference is a duplicate that was deleted;
  // runtime generation emits the copy where the no-comments skill links to it.
  if (rel === 'skills/no-comments/references/comment-sicko.md') return 'agents/comment-sicko.md'
  return undefined
}

export function collectTextInventory(root: string): TextInventory {
  const rels: string[] = []
  for (const name of ROOT_MARKDOWN) if (fs.existsSync(path.join(root, name))) rels.push(name)
  for (const dir of ['docs', 'skills', 'agents', 'automations']) {
    for (const rel of walk(path.join(root, dir), root)) {
      if (/\.md$/iu.test(rel) || /\.(?:yaml|yml)$/iu.test(rel)) rels.push(rel)
    }
  }
  rels.sort((a, b) => a.localeCompare(b))
  const files: TextFileRecord[] = []
  let nextId = 1
  for (const rel of rels) {
    const raw = fs.readFileSync(path.join(root, rel))
    const text = raw.toString('utf8')
    const markdown = /\.md$/iu.test(rel)
    const generated = rel.includes('/agents/openai.yaml') && text.includes('mirror-assets/codex-policy.py')
    const statements = generated || !markdown ? (generated ? [] : yamlStatements(rel, text, nextId)) : markdownStatements(rel, text, nextId)
    nextId += statements.length
    files.push({
      path: rel, kind: markdown ? 'markdown' : 'prompt-config', bytes: raw.byteLength,
      lines: text.split(/\r?\n/u).length, sha256: sha(raw), generated,
      ...(generated ? { structuralOnly: true } : {}),
      ...(canonicalFor(rels, rel, sha(raw)) ? { canonicalOf: canonicalFor(rels, rel, sha(raw)) } : {}),
      statements,
    })
  }
  const markdownFiles = files.filter(file => file.kind === 'markdown')
  const configFiles = files.filter(file => file.kind === 'prompt-config')
  return {
    formatVersion: 1,
    scope: 'Source-controlled agent-facing text: root Markdown, docs/, skills/, agents/, automations/; runtime and lib are generated projections and excluded from independent counts.',
    totals: {
      files: files.length, markdownFiles: markdownFiles.length,
      markdownBytes: markdownFiles.reduce((sum, file) => sum + file.bytes, 0),
      configFiles: configFiles.length, statements: files.reduce((sum, file) => sum + file.statements.length, 0),
    },
    files,
  }
}

/** The adapter strings are prompts embedded in code, not Markdown. Keep them visible to the statement audit. */
export function collectEmbeddedPromptInventory(root: string): TextFileRecord[] {
  const rel = 'src/host/adapter.ts'
  const raw = fs.readFileSync(path.join(root, rel), 'utf8')
  const out: TextFileRecord[] = []
  const patterns: readonly [string, RegExp][] = [
    ['CORE', /const CORE = \[([\s\S]*?)\n\]/u],
    ['adaptAgentText.note', /const note = \[([\s\S]*?)\n {2}\]\.join\(/u],
  ]
  let nextId = 900001
  for (const [name, pattern] of patterns) {
    const match = pattern.exec(raw)
    if (!match) throw new Error('找不到内嵌提示 ' + name)
    const strings = [...match[1].matchAll(/'([^']*)'/gu)].map(item => item[1] ?? '')
    const statements: TextStatement[] = []
    for (const item of strings) {
      const cleaned = item.replace(/^[-*]\s+/u, '').trim()
      if (!cleaned) continue
      for (const piece of splitSentences(cleaned)) {
        const id = 'AT-' + String(nextId++).padStart(6, '0')
        statements.push({ id, file: rel + '#' + name, line: 0, endLine: 0, kind: 'prose', text: piece, sha256: sha(piece) })
      }
    }
    const joined = strings.join('\n')
    out.push({ path: rel + '#' + name, kind: 'prompt-constant', bytes: Buffer.byteLength(joined), lines: strings.length, sha256: sha(joined), generated: false, statements })
  }
  return out
}
