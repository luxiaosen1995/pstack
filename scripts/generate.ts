import path from 'node:path'
import { generateRuntime, syncGeneratedCatalog } from '../src/host/generator.ts'
import { syncAgentPrompts } from './agent-text/sync-agent-prompts.ts'

const root = process.cwd()
syncGeneratedCatalog(root)
syncAgentPrompts(root)
const manifest = generateRuntime(root, path.join(root, 'runtime'))
process.stdout.write(`已生成目录与 runtime：${manifest.skills.length} 个技能，源摘要 ${manifest.sourceDigest.slice(0, 12)}…\n`)
