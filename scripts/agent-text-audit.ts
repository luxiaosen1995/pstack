import fs from 'node:fs'
import path from 'node:path'
import type { TextFileRecord, TextInventory } from './agent-text/inventory.ts'
import { collectEmbeddedPromptInventory, collectTextInventory } from './agent-text/inventory.ts'
import { applyRetention, classifyInventory, inventoryByCategory } from './agent-text/classify.ts'

interface SourceSnapshot extends TextInventory {
  readonly embeddedPrompts?: readonly TextFileRecord[]
}

const root = process.cwd()
const outDir = path.join(root, 'audit/agent-text')
fs.mkdirSync(outDir, { recursive: true })
const sourceFile = path.join(outDir, 'source-inventory.json')
let inventory: TextInventory = fs.existsSync(sourceFile)
  ? JSON.parse(fs.readFileSync(sourceFile, 'utf8'))
  : classifyInventory(collectTextInventory(root))
const sourceSnapshot: SourceSnapshot = fs.existsSync(sourceFile) ? JSON.parse(fs.readFileSync(sourceFile, 'utf8')) : { formatVersion: 1, scope: '', totals: { files: 0, markdownFiles: 0, markdownBytes: 0, configFiles: 0, statements: 0 }, files: [] }
let retainedSource: (file: { path: string }) => boolean = () => false
let retentionReason = ''
const retentionFile = path.join(outDir, 'retention.json')
let mode = 'classified'
if (fs.existsSync(retentionFile)) {
  const retentionValue: unknown = JSON.parse(fs.readFileSync(retentionFile, 'utf8'))
  if (typeof retentionValue !== 'object' || retentionValue === null || !('tier' in retentionValue) || !('retainedPrefixes' in retentionValue) || !('reason' in retentionValue)) throw new Error('retention.json 格式无效')
  if (typeof retentionValue.tier !== 'string' || typeof retentionValue.reason !== 'string' || !Array.isArray(retentionValue.retainedPrefixes) || retentionValue.retainedPrefixes.some(item => typeof item !== 'string')) throw new Error('retention.json 字段类型无效')
  const retention = { tier: retentionValue.tier, reason: retentionValue.reason, retainedPrefixes: retentionValue.retainedPrefixes.filter((item): item is string => typeof item === 'string') }
  const retained = (file: { path: string }) => retention.retainedPrefixes.some(prefix => file.path === prefix || file.path.startsWith(prefix))
  inventory = applyRetention(inventory, file => retained(file), retention.reason)
  retainedSource = retained
  retentionReason = retention.reason
  mode = 'final:' + retention.tier
}
const sourceEmbedded = sourceSnapshot.embeddedPrompts
const embeddedBase: readonly TextFileRecord[] = sourceEmbedded && sourceEmbedded.length > 0
  ? sourceEmbedded
  : classifyInventory({ formatVersion: 1, scope: 'embedded source prompt strings', totals: { files: 0, markdownFiles: 0, markdownBytes: 0, configFiles: 0, statements: 0 }, files: collectEmbeddedPromptInventory(root) }).files
const embedded = mode === 'classified' ? embeddedBase : embeddedBase.map(file => ({
  ...file,
  statements: file.statements.map(statement => statement.category === 'J'
    ? { ...statement, status: retainedSource(file) ? 'retained-blind' : 'deleted-blind', evidence: retainedSource(file) ? statement.evidence + ' ' + retentionReason : statement.evidence + ' 预登记消融规则淘汰。' }
    : statement),
}))
const allFiles = [...inventory.files, ...embedded]
const output = { ...inventory, embeddedPrompts: embedded, categories: inventoryByCategory(inventory) }
fs.writeFileSync(path.join(outDir, 'inventory.json'), JSON.stringify(output, null, 2) + '\n')
const count = (category: string) => inventory.files.flatMap(file => file.statements).filter(statement => statement.category === category).length
process.stdout.write(JSON.stringify({ mode, files: inventory.totals.files, markdownFiles: inventory.totals.markdownFiles, markdownBytes: inventory.totals.markdownBytes, statements: inventory.totals.statements, embeddedStatements: embedded.reduce((sum, file) => sum + file.statements.length, 0), categories: { D: count('D'), M: count('M'), J: count('J') }, allFiles: allFiles.length }, null, 2) + '\n')
