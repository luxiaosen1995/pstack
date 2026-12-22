import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { dshSkillName, type SkillCatalogEntry } from '../shared/types.ts'
import { ADAPTER_VERSION, buildSkillAdapter } from './adapter.ts'
import { parseMarkdown, serializeSkillFrontmatter } from './frontmatter.ts'
import { PREVIEW_MAX_CHARS, buildSkillPreview } from './preview.ts'
import { parseRuntimeManifest, parseSkillCatalog, type RuntimeManifest, type RuntimeManifestSkill } from './runtime-schema.ts'

export const RUNTIME_SCHEMA_VERSION = 1
export const RUNTIME_MANIFEST = 'manifest.json'
export const CATALOG_SOURCE = 'skills/catalog.json'
export const GENERATED_CATALOG = 'src/shared/catalog.ts'
export const GENERATED_PREVIEWS = 'src/shared/previews.ts'
export type { RuntimeManifest, RuntimeManifestSkill } from './runtime-schema.ts'
export const GENERATOR_SOURCE_FILES = [
  'src/host/frontmatter.ts', 'src/host/adapter.ts', 'src/host/preview.ts', 'src/host/generator.ts',
  'src/host/runtime-schema.ts', 'src/shared/types.ts',
] as const

function listFiles(dir: string, base = dir): string[] {
  if (!fs.existsSync(dir)) return []
  const out: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.name === '.DS_Store' || entry.name === 'node_modules') continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...listFiles(full, base))
    else if (entry.isFile()) out.push(path.relative(base, full).split(path.sep).join('/'))
  }
  return out
}

/** Structured UI metadata lives beside the skills it describes. The generated TS module is only a typed projection. */
export function loadSkillCatalog(root: string): readonly SkillCatalogEntry[] {
  const file = path.join(root, CATALOG_SOURCE)
  if (!fs.existsSync(file)) return []
  return parseSkillCatalog(fs.readFileSync(file, 'utf8'))
}

export function syncGeneratedCatalog(root: string): readonly SkillCatalogEntry[] {
  const catalog = loadSkillCatalog(root)
  const header = '// 由 scripts/generate.ts 从 skills/catalog.json 生成；界面与生成器只读这个投影。\n'
  const body = 'import type { SkillCatalogEntry } from \'./types.ts\'\n\nexport const SKILL_CATALOG: readonly SkillCatalogEntry[] = ' + JSON.stringify(catalog, null, 2) + '\n'
  fs.writeFileSync(path.join(root, GENERATED_CATALOG), header + body, 'utf8')
  return catalog
}

function renderGeneratedPreviews(root: string, catalog: readonly SkillCatalogEntry[]): string {
  const previews: Record<string, string> = {}
  for (const entry of catalog) {
    const source = path.join(root, 'skills', entry.id, 'SKILL.md')
    if (!fs.existsSync(source)) throw new Error('技能 ' + entry.id + ' 缺少源正文，无法生成预览')
    previews[entry.id] = buildSkillPreview(fs.readFileSync(source, 'utf8'), PREVIEW_MAX_CHARS)
  }
  const header = '// 由 scripts/generate.ts 从每份技能正文生成；只供悬停预览，不是完整技能正文。\n'
  const body = 'export const SKILL_PREVIEW_MAX_CHARS = ' + PREVIEW_MAX_CHARS + '\n\nexport const SKILL_PREVIEWS: Readonly<Record<string, string>> = ' + JSON.stringify(previews, null, 2) + '\n'
  return header + body
}

/** 写客户端短摘录；只接受目录里的技能，未知条目或空正文在生成期失败。 */
export function writeGeneratedPreviews(root: string, catalog: readonly SkillCatalogEntry[]): void {
  fs.writeFileSync(path.join(root, GENERATED_PREVIEWS), renderGeneratedPreviews(root, catalog), 'utf8')
}

export function syncGeneratedPreviews(root: string): void {
  writeGeneratedPreviews(root, loadSkillCatalog(root))
}

export function checkPreviewsFresh(root: string): { ok: boolean; message: string } {
  const file = path.join(root, GENERATED_PREVIEWS)
  if (!fs.existsSync(file)) return { ok: false, message: '缺少生成的正文预览，请先运行 pnpm generate' }
  const expected = renderGeneratedPreviews(root, loadSkillCatalog(root))
  if (fs.readFileSync(file, 'utf8') === expected) return { ok: true, message: '正文预览与源技能一致' }
  return { ok: false, message: '正文预览落后于源技能，请重新运行 pnpm generate' }
}

/** 计算所有会影响运行时副本的输入摘要；只用于判断生成物是否落后，不是安全边界。 */
export function computeSourceDigest(root: string): string {
  const hash = crypto.createHash('sha256')
  const inputs: string[] = []
  for (const rel of ['skills', 'docs', 'agents']) {
    for (const file of listFiles(path.join(root, rel))) inputs.push(rel + '/' + file)
  }
  if (fs.existsSync(path.join(root, 'README.md'))) inputs.push('README.md')
  inputs.push(...GENERATOR_SOURCE_FILES)
  inputs.sort()
  for (const rel of inputs) {
    hash.update(rel + '\0')
    hash.update(fs.readFileSync(path.join(root, rel)))
    hash.update('\0')
  }
  hash.update('adapter-version:' + ADAPTER_VERSION)
  return hash.digest('hex')
}

export function renderSkillFile(entry: SkillCatalogEntry, originalText: string, catalog: readonly SkillCatalogEntry[]): string {
  const { meta, body } = parseMarkdown(originalText)
  if (meta.name !== entry.id) throw new Error(`技能 ${entry.id} 的源 frontmatter name 为 ${meta.name ?? '空'}，与目录不一致`)
  if (body === '') throw new Error(`技能 ${entry.id} 没有正文`)
  const description = entry.title + '：' + entry.summary
  const adapter = buildSkillAdapter(entry, catalog)
  return serializeSkillFrontmatter(dshSkillName(entry.id), description) + '\n\n' + adapter + '\n\n---\n\n' + body.trim() + '\n'
}

function copyIfExists(from: string, to: string): void {
  if (!fs.existsSync(from)) return
  fs.mkdirSync(path.dirname(to), { recursive: true })
  fs.cpSync(from, to, { recursive: true })
}

export function generateRuntime(root: string, outDir: string): RuntimeManifest {
  const sourceSkills = path.join(root, 'skills')
  const catalog = loadSkillCatalog(root)
  const sourceIds = fs.existsSync(sourceSkills) ? fs.readdirSync(sourceSkills).filter(id => fs.existsSync(path.join(sourceSkills, id, 'SKILL.md'))).sort() : []
  const catalogIds = catalog.map(entry => entry.id).sort()
  if (JSON.stringify(sourceIds) !== JSON.stringify(catalogIds)) {
    const missing = sourceIds.filter(id => !catalogIds.includes(id))
    const extra = catalogIds.filter(id => !sourceIds.includes(id))
    throw new Error(`技能目录与源文件不一致；未入目录：${missing.join('、') || '无'}；无源文件：${extra.join('、') || '无'}`)
  }

  fs.rmSync(outDir, { recursive: true, force: true })
  fs.mkdirSync(path.join(outDir, 'skills'), { recursive: true })
  const manifestSkills: RuntimeManifestSkill[] = []
  for (const entry of catalog) {
    const sourceDir = path.join(sourceSkills, entry.id)
    const targetDir = path.join(outDir, 'skills', entry.id)
    fs.mkdirSync(targetDir, { recursive: true })
    for (const item of fs.readdirSync(sourceDir)) {
      if (item === 'SKILL.md' || item === '.DS_Store') continue
      fs.cpSync(path.join(sourceDir, item), path.join(targetDir, item), { recursive: true })
    }
    const original = fs.readFileSync(path.join(sourceDir, 'SKILL.md'), 'utf8')
    fs.writeFileSync(path.join(targetDir, 'SKILL.md'), renderSkillFile(entry, original, catalog), 'utf8')
    if (entry.id === 'no-comments') {
      const commentPrompt = path.join(root, 'agents', 'comment-sicko.md')
      if (fs.existsSync(commentPrompt)) {
        fs.mkdirSync(path.join(targetDir, 'references'), { recursive: true })
        fs.copyFileSync(commentPrompt, path.join(targetDir, 'references', 'comment-sicko.md'))
      }
    }
    manifestSkills.push({
      id: entry.id, dshName: dshSkillName(entry.id), title: entry.title, summary: entry.summary, group: entry.group,
      keywords: [...entry.keywords], dependencies: [...entry.dependencies], ...(entry.externalTools ? { externalTools: entry.externalTools } : {}), ...(entry.note ? { note: entry.note } : {}),
      file: 'skills/' + entry.id + '/SKILL.md', directory: 'skills/' + entry.id,
    })
  }
  copyIfExists(path.join(root, 'docs'), path.join(outDir, 'docs'))
  copyIfExists(path.join(root, 'agents'), path.join(outDir, 'agents'))
  copyIfExists(path.join(root, 'README.md'), path.join(outDir, 'README.md'))

  const manifest: RuntimeManifest = {
    schemaVersion: RUNTIME_SCHEMA_VERSION,
    generator: 'dsh-pstack',
    adapterVersion: ADAPTER_VERSION,
    sourceDigest: computeSourceDigest(root),
    skills: manifestSkills,
  }
  fs.writeFileSync(path.join(outDir, RUNTIME_MANIFEST), JSON.stringify(manifest, null, 2) + '\n', 'utf8')
  return manifest
}

export function checkRuntimeFresh(root: string, outDir = path.join(root, 'runtime')): { ok: boolean; message: string } {
  const manifestFile = path.join(outDir, RUNTIME_MANIFEST)
  if (!fs.existsSync(manifestFile)) return { ok: false, message: '缺少运行时清单，请先运行 pnpm generate' }
  let manifest: RuntimeManifest
  try { manifest = parseRuntimeManifest(fs.readFileSync(manifestFile, 'utf8')) } catch (cause) {
    return { ok: false, message: '运行时清单无效：' + (cause instanceof Error ? cause.message : String(cause)) }
  }
  const expectedDigest = computeSourceDigest(root)
  if (manifest.sourceDigest !== expectedDigest) return { ok: false, message: '运行时副本落后于源文件，请重新运行 pnpm generate' }
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-pstack-check-'))
  try {
    const expected = generateRuntime(root, path.join(temp, 'runtime'))
    const expectedFiles = listFiles(path.join(temp, 'runtime'))
    const actualFiles = listFiles(outDir)
    if (JSON.stringify(expectedFiles) !== JSON.stringify(actualFiles)) return { ok: false, message: 'runtime 文件集合与生成器输出不一致，请重新运行 pnpm generate' }
    for (const rel of expectedFiles) {
      if (!fs.readFileSync(path.join(temp, 'runtime', rel)).equals(fs.readFileSync(path.join(outDir, rel)))) {
        return { ok: false, message: 'runtime/' + rel + ' 与生成器输出不一致，请重新运行 pnpm generate' }
      }
    }
    return { ok: true, message: `运行时副本一致：${expected.skills.length} 个技能，摘要 ${expected.sourceDigest.slice(0, 12)}…` }
  } finally {
    fs.rmSync(temp, { recursive: true, force: true })
  }
}
