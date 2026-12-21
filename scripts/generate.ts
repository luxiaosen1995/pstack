import path from 'node:path'
import { generateRuntime } from '../src/host/generator.ts'

const root = process.cwd()
const manifest = generateRuntime(root, path.join(root, 'runtime'))
process.stdout.write(`已生成 runtime：${manifest.skills.length} 个技能，源摘要 ${manifest.sourceDigest.slice(0, 12)}…\n`)
