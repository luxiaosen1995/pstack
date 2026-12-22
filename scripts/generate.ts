import path from 'node:path'
import { generateRuntime, syncGeneratedCatalog, syncGeneratedPreviews } from '../src/host/generator.ts'

const root = process.cwd()
syncGeneratedCatalog(root)
syncGeneratedPreviews(root)
const manifest = generateRuntime(root, path.join(root, 'runtime'))
process.stdout.write(`已生成目录、正文预览与 runtime：${manifest.skills.length} 个技能，源摘要 ${manifest.sourceDigest.slice(0, 12)}…\n`)
