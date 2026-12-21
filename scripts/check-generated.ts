import { checkRuntimeFresh } from '../src/host/generator.ts'

const result = checkRuntimeFresh(process.cwd())
process.stdout.write((result.ok ? '✓ ' : '✗ ') + result.message + '\n')
process.exitCode = result.ok ? 0 : 1
