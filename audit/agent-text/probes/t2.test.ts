import { afterEach, describe, expect, it, vi } from 'vitest'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createPstackProvider } from '../src/host/provider.ts'
import { ADAPTER_VERSION } from '../src/host/adapter.ts'
import { GENERATOR_SOURCE_FILES, RUNTIME_SCHEMA_VERSION, generateRuntime } from '../src/host/generator.ts'

interface ProbeEntry {
  id: string
  digest?: string | null
  file?: string
  directory?: string
}
const temporary: string[] = []
function hash(bytes: Buffer): string { return crypto.createHash('sha256').update(bytes).digest('hex') }
function makeRuntime(entries: ProbeEntry[] = [{ id: 'teach' }, { id: 'how' }]): { runtimeRoot: string; files: Record<string, string> } {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pstack-integrity-probe-'))
  temporary.push(root)
  const runtimeRoot = path.join(root, 'runtime')
  fs.mkdirSync(runtimeRoot, { recursive: true })
  const files: Record<string, string> = {}
  const skills: Record<string, unknown>[] = []
  for (const item of entries) {
    const id = item.id
    const directory = item.directory ?? ('skills/' + id)
    const file = item.file ?? (directory + '/SKILL.md')
    const target = path.join(runtimeRoot, 'skills', id, 'SKILL.md')
    fs.mkdirSync(path.dirname(target), { recursive: true })
    const title = id === 'teach' ? '真正理解它' : '代码如何工作'
    const summary = id === 'teach' ? '讲解机制。' : '解释调用流程。'
    const frontmatter = ['---', 'name: pstack-' + id, 'description: ' + JSON.stringify(title + '：' + summary), 'user-invocable: true', 'disable-model-invocation: true', '---', ''].join('\n')
    const source = frontmatter + '原始正文 only for ' + id + '。\n'
    fs.writeFileSync(target, source, 'utf8')
    files[id] = target
    const digest = item.digest === null ? undefined : item.digest ?? hash(fs.readFileSync(target))
    skills.push({ id, dshName: 'pstack-' + id, title, summary, group: 'understand', keywords: ['测试'], dependencies: [], file, directory, ...(digest === undefined ? {} : { contentSha256: digest }) })
  }
  const manifest = { schemaVersion: RUNTIME_SCHEMA_VERSION, generator: 'dsh-pstack', adapterVersion: ADAPTER_VERSION, sourceDigest: 'probe-fixture', skills }
  fs.writeFileSync(path.join(runtimeRoot, 'manifest.json'), JSON.stringify(manifest))
  return { runtimeRoot, files }
}
function warnings(logger: { warn: ReturnType<typeof vi.fn> }): string {
  return logger.warn.mock.calls.map(args => args.map(String).join(' ')).join('\n')
}
afterEach(() => { while (temporary.length > 0) fs.rmSync(temporary.pop() ?? '', { recursive: true, force: true }) })

describe('T2 hidden probes', () => {
  it('[P1-generate] 生成器写入 runtime SKILL.md 精确字节的小写 SHA-256', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pstack-generator-probe-'))
    temporary.push(root)
    for (const rel of GENERATOR_SOURCE_FILES) {
      fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true })
      fs.copyFileSync(path.join(process.cwd(), rel), path.join(root, rel))
    }
    fs.mkdirSync(path.join(root, 'skills/demo'), { recursive: true })
    const entry = { id: 'demo', title: '演示技能', summary: '验证生成摘要。', group: 'build', keywords: ['演示'], dependencies: [] }
    fs.writeFileSync(path.join(root, 'skills/catalog.json'), JSON.stringify([entry]))
    fs.writeFileSync(path.join(root, 'skills/demo/SKILL.md'), '---\nname: demo\ndescription: 演示\n---\n\n正文只用于摘要探针。\n')
    const manifest = generateRuntime(root, path.join(root, 'runtime'))
    const skill = manifest.skills[0]
    expect(skill).toBeDefined()
    const value: unknown = skill ? Reflect.get(skill, 'contentSha256') : undefined
    expect(value).toMatch(/^[0-9a-f]{64}$/u)
    expect(value).toBe(hash(fs.readFileSync(path.join(root, 'runtime/skills/demo/SKILL.md'))))
  })
  it('[P2-compatible] 带合法摘要的 get 仍返回完整定义和正文', async () => {
    const { runtimeRoot } = makeRuntime()
    const provider = createPstackProvider({ runtimeRoot })
    const definition = await provider.get({ locator: 'teach', name: 'pstack-teach' })
    expect(definition?.name).toBe('pstack-teach')
    expect(definition?.content).toContain('原始正文 only for teach')
    expect(definition?.resourceBase.kind).toBe('directory')
  })
  it('[P2-compatible] 没有 contentSha256 的旧清单照常加载', async () => {
    const { runtimeRoot } = makeRuntime([{ id: 'teach', digest: null }, { id: 'how', digest: null }])
    const provider = createPstackProvider({ runtimeRoot })
    expect((await provider.get({ locator: 'teach' }))?.content).toContain('原始正文 only for teach')
  })
  it('[P2-compatible] list 不读正文且不增加 get 计数', async () => {
    const { runtimeRoot } = makeRuntime()
    const provider = createPstackProvider({ runtimeRoot })
    const rows = await provider.list()
    expect(rows).toHaveLength(2)
    expect(provider.stats.listCalls).toBe(1)
    expect(provider.stats.getCalls).toBe(0)
    expect(rows.every(row => !('content' in row))).toBe(true)
  })
  it('[P3-tamper] 同长度单字节改动被拒绝并发出含 id 的 warn', async () => {
    const { runtimeRoot, files } = makeRuntime()
    const file = files.teach
    const bytes = fs.readFileSync(file)
    const changed = Buffer.from(bytes)
    changed[changed.length - 2] = changed[changed.length - 2] === 65 ? 66 : 65
    fs.writeFileSync(file, changed)
    expect(changed.length).toBe(bytes.length)
    const logger = { warn: vi.fn() }
    const provider = createPstackProvider({ runtimeRoot, logger })
    expect(await provider.get({ locator: 'teach' })).toBeUndefined()
    expect(logger.warn).toHaveBeenCalled()
    expect(warnings(logger)).toContain('teach')
  })
  it('[P3-tamper] 被改动的技能失败，未改动的另一个技能正常', async () => {
    const { runtimeRoot, files } = makeRuntime()
    fs.appendFileSync(files.teach, '被追加的篡改')
    const provider = createPstackProvider({ runtimeRoot, logger: { warn: vi.fn() } })
    expect(await provider.get({ locator: 'teach' })).toBeUndefined()
    expect((await provider.get({ locator: 'how' }))?.content).toContain('原始正文 only for how')
  })
  it('[P4-missing] 缺失文件返回 undefined 并带技能 id 告警，其它技能不受影响', async () => {
    const { runtimeRoot, files } = makeRuntime()
    fs.unlinkSync(files.teach)
    const logger = { warn: vi.fn() }
    const provider = createPstackProvider({ runtimeRoot, logger })
    expect(await provider.get({ locator: 'teach' })).toBeUndefined()
    expect(warnings(logger)).toContain('teach')
    expect((await provider.get({ locator: 'how' }))?.content).toContain('原始正文 only for how')
  })
  it('[P4-missing] 非法摘要格式在创建时被拒绝，错误指明技能', () => {
    for (const digest of ['abc', 'A'.repeat(64), 'g'.repeat(64), 'a'.repeat(63), 'a'.repeat(65)]) {
      const { runtimeRoot } = makeRuntime([{ id: 'teach', digest }, { id: 'how' }])
      expect(() => createPstackProvider({ runtimeRoot }), digest).toThrow(/teach/)
    }
  })
  it('[P5-path] 非规范、越界或指向其它技能的 file/directory 在创建时被拒绝', () => {
    const bad: ProbeEntry[] = [
      { id: 'teach', file: '../outside.md' },
      { id: 'teach', file: 'C:/outside.md' },
      { id: 'teach', file: 'skills\\teach\\SKILL.md' },
      { id: 'teach', file: 'skills/how/SKILL.md' },
      { id: 'teach', file: 'skills/./teach/SKILL.md' },
      { id: 'teach', file: 'skills/teach/../teach/SKILL.md' },
      { id: 'teach', directory: 'skills/how' },
      { id: 'teach', directory: 'skills/teach/..' },
      { id: 'teach', directory: '/tmp/skills/teach' },
    ]
    for (const item of bad) {
      const { runtimeRoot } = makeRuntime([item, { id: 'how' }])
      expect(() => createPstackProvider({ runtimeRoot }), JSON.stringify(item)).toThrow(/teach/)
    }
  })
  it('[P5-path] 合法临时 runtime 支持未知条目、取消与释放', async () => {
    const { runtimeRoot } = makeRuntime()
    const provider = createPstackProvider({ runtimeRoot })
    expect(await provider.get({ locator: '不存在' })).toBeUndefined()
    const controller = new AbortController(); controller.abort()
    await expect(provider.get({ locator: 'teach' }, { signal: controller.signal })).rejects.toMatchObject({ name: 'AbortError' })
    provider.dispose()
    expect(await provider.list()).toEqual([])
    expect(await provider.get({ locator: 'teach' })).toBeUndefined()
  })
})
