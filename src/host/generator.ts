import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { SKILL_CATALOG } from '../shared/catalog.ts'
import { dshSkillName, type SkillCatalogEntry } from '../shared/types.ts'
import { adaptAgentText, ADAPTER_VERSION, buildSkillAdapter } from './adapter.ts'
import { parseMarkdown, serializeSkillFrontmatter } from './frontmatter.ts'

export const RUNTIME_SCHEMA_VERSION = 1
export const RUNTIME_MANIFEST = 'manifest.json'
export const GENERATOR_SOURCE_FILES = [
  'src/host/frontmatter.ts', 'src/host/adapter.ts', 'src/host/generator.ts',
  'src/shared/catalog.ts', 'src/shared/types.ts',
] as const

export interface RuntimeManifestSkill {
  readonly id: string
  readonly dshName: string
  readonly title: string
  readonly summary: string
  readonly group: SkillCatalogEntry['group']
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

export function renderSkillFile(entry: SkillCatalogEntry, originalText: string): string {
  const { meta, body } = parseMarkdown(originalText)
  if (meta.name !== entry.id) throw new Error(`技能 ${entry.id} 的源 frontmatter name 为 ${meta.name ?? '空'}，与目录不一致`)
  if (body === '') throw new Error(`技能 ${entry.id} 没有正文`)
  const description = entry.title + '：' + entry.summary
  const adapter = buildSkillAdapter(entry, SKILL_CATALOG)
  return serializeSkillFrontmatter(dshSkillName(entry.id), description) + adapter + '\n\n---\n\n' + body.trim() + '\n'
}

function copyIfExists(from: string, to: string): void {
  if (!fs.existsSync(from)) return
  fs.mkdirSync(path.dirname(to), { recursive: true })
  fs.cpSync(from, to, { recursive: true })
}

function adaptAgents(root: string): void {
  const files: string[] = []
  const rootAgents = path.join(root, 'agents')
  if (fs.existsSync(rootAgents)) {
    for (const entry of fs.readdirSync(rootAgents)) if (entry.endsWith('.md')) files.push(path.join(rootAgents, entry))
  }
  const worker = path.join(root, 'skills', 'poteto-mode', 'worker.md')
  if (fs.existsSync(worker)) files.push(worker)
  for (const file of files) {
    const original = fs.readFileSync(file, 'utf8')
    if (!original.includes('DSH 运行约定（pstack 生成）')) fs.writeFileSync(file, adaptAgentText(original), 'utf8')
  }
}

export function generateRuntime(root: string, outDir: string): RuntimeManifest {
  const sourceSkills = path.join(root, 'skills')
  if (!fs.existsSync(sourceSkills)) throw new Error('找不到源技能目录：' + sourceSkills)
  const sourceIds = fs.readdirSync(sourceSkills).filter(id => fs.existsSync(path.join(sourceSkills, id, 'SKILL.md'))).sort()
  const catalogIds = SKILL_CATALOG.map(entry => entry.id).sort()
  if (JSON.stringify(sourceIds) !== JSON.stringify(catalogIds)) {
    const missing = sourceIds.filter(id => !catalogIds.includes(id))
    const extra = catalogIds.filter(id => !sourceIds.includes(id))
    throw new Error(`技能目录与源文件不一致；未入目录：${missing.join('、') || '无'}；无源文件：${extra.join('、') || '无'}`)
  }

  fs.rmSync(outDir, { recursive: true, force: true })
  fs.mkdirSync(path.join(outDir, 'skills'), { recursive: true })
  const manifestSkills: RuntimeManifestSkill[] = []
  for (const entry of SKILL_CATALOG) {
    const sourceDir = path.join(sourceSkills, entry.id)
    const targetDir = path.join(outDir, 'skills', entry.id)
    fs.mkdirSync(targetDir, { recursive: true })
    for (const item of fs.readdirSync(sourceDir)) {
      if (item === 'SKILL.md' || item === '.DS_Store') continue
      fs.cpSync(path.join(sourceDir, item), path.join(targetDir, item), { recursive: true })
    }
    const original = fs.readFileSync(path.join(sourceDir, 'SKILL.md'), 'utf8')
    fs.writeFileSync(path.join(targetDir, 'SKILL.md'), renderSkillFile(entry, original), 'utf8')
    manifestSkills.push({
      id: entry.id, dshName: dshSkillName(entry.id), title: entry.title, summary: entry.summary, group: entry.group,
      keywords: [...entry.keywords], dependencies: [...entry.dependencies], ...(entry.externalTools ? { externalTools: entry.externalTools } : {}), ...(entry.note ? { note: entry.note } : {}),
      file: 'skills/' + entry.id + '/SKILL.md', directory: 'skills/' + entry.id,
    })
  }
  copyIfExists(path.join(root, 'docs'), path.join(outDir, 'docs'))
  copyIfExists(path.join(root, 'agents'), path.join(outDir, 'agents'))
  copyIfExists(path.join(root, 'README.md'), path.join(outDir, 'README.md'))
  adaptAgents(outDir)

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
  const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8')) as RuntimeManifest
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
