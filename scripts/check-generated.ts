import { checkPreviewsFresh, checkRuntimeFresh } from '../src/host/generator.ts'

const root = process.cwd()
const runtime = checkRuntimeFresh(root)
process.stdout.write((runtime.ok ? '✓ ' : '✗ ') + runtime.message + '\n')
const previews = checkPreviewsFresh(root)
process.stdout.write((previews.ok ? '✓ ' : '✗ ') + previews.message + '\n')
process.exitCode = runtime.ok && previews.ok ? 0 : 1
