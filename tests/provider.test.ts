import { afterEach, describe, expect, it, vi } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createPstackProvider, PROVIDER_NAME, PSTACK_SKILL_RANK } from '../src/host/provider.ts'
import { ADAPTER_VERSION } from '../src/host/adapter.ts'
import { RUNTIME_SCHEMA_VERSION } from '../src/host/generator.ts'
import type { RuntimeManifest, RuntimeManifestSkill } from '../src/host/runtime-schema.ts'

const temporary: string[] = []
function runtimeFixture(entries: readonly Record<string, unknown>[] = [
  { id: 'teach', title: '真正理解它', summary: '讲解机制。', group: 'understand', keywords: ['教学'], dependencies: ['how'], externalTools: '图像工具' },
  { id: 'how', title: '代码如何工作', summary: '解释调用流程。', group: 'understand', keywords: ['原理'], dependencies: [] },
]): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pstack-provider-'))
  temporary.push(root)
  const runtime = path.join(root, 'runtime')
  fs.mkdirSync(runtime, { recursive: true })
  const skills: RuntimeManifestSkill[] = []
  for (const record of entries) {
    const id = String(record.id)
    const title = String(record.title)
    const summary = String(record.summary)
    const keywords = Array.isArray(record.keywords) ? record.keywords.map(String) : []
    const dependencies = Array.isArray(record.dependencies) ? record.dependencies.map(String) : []
    const group = record.group === 'understand' ? 'understand' : 'review'
    const directory = 'skills/' + id
    fs.mkdirSync(path.join(runtime, directory), { recursive: true })
    const tools = typeof record.externalTools === 'string' ? record.externalTools : undefined
    const frontmatter = ['---', 'name: pstack-' + id, 'description: ' + JSON.stringify(title + '：' + summary), 'user-invocable: true', 'disable-model-invocation: true', '---', ''].join('\n')
    fs.writeFileSync(path.join(runtime, directory, 'SKILL.md'), frontmatter + title + ' 正文，只有 get 才读取。\n', 'utf8')
    skills.push({ id, dshName: 'pstack-' + id, title, summary, group, keywords, dependencies, ...(tools === undefined ? {} : { externalTools: tools }), file: directory + '/SKILL.md', directory })
  }
  const manifest: RuntimeManifest = { schemaVersion: RUNTIME_SCHEMA_VERSION, generator: 'dsh-pstack', adapterVersion: ADAPTER_VERSION, sourceDigest: 'fixture-digest', skills }
  fs.writeFileSync(path.join(runtime, 'manifest.json'), JSON.stringify(manifest))
  return runtime
}
afterEach(() => { while (temporary.length > 0) fs.rmSync(temporary.pop() ?? '', { recursive: true, force: true }) })

describe('pstack SkillProvider 按需加载', () => {
  it('list 返回清单条目，不读取正文', async () => {
    const runtimeRoot = runtimeFixture()
    const provider = createPstackProvider({ runtimeRoot })
    const candidates = await provider.list()
    expect(provider.name).toBe(PROVIDER_NAME)
    expect(candidates).toHaveLength(2)
    expect(provider.stats.listCalls).toBe(1)
    expect(provider.stats.getCalls).toBe(0)
    for (const candidate of candidates) {
      expect(candidate.name).toMatch(/^pstack-/)
      expect(candidate.description).toMatch(/[\u4e00-\u9fff]/u)
      expect(candidate.invocation).toEqual({ modelInvocable: false, userInvocable: true })
      expect(candidate.provider).toBe('pstack')
      expect(candidate.source).toBe('pstack')
      expect(candidate.rank).toBe(PSTACK_SKILL_RANK)
      expect('content' in candidate).toBe(false)
    }
    expect(candidates.find(candidate => candidate.name === 'pstack-teach')?.metadata).toMatchObject({ externalTools: '图像工具' })
    expect(candidates.find(candidate => candidate.name === 'pstack-how')?.metadata).not.toHaveProperty('externalTools')
  })

  it('get 才读取选中的正文，返回规范定义与资源目录', async () => {
    const runtimeRoot = runtimeFixture()
    const provider = createPstackProvider({ runtimeRoot })
    const teach = (await provider.list()).find(candidate => candidate.name === 'pstack-teach')
    expect(teach).toBeDefined()
    expect(provider.stats.getCalls).toBe(0)
    const definition = teach ? await provider.get(teach) : undefined
    expect(provider.stats.getCalls).toBe(1)
    expect(definition?.name).toBe('pstack-teach')
    expect(definition?.content).toContain('只有 get 才读取')
    expect(definition?.content).not.toMatch(/^---/)
    expect(definition?.resourceBase.kind).toBe('directory')
    expect(definition?.path).toBe(path.join(runtimeRoot, 'skills', 'teach', 'SKILL.md'))
    expect(definition?.invocation.modelInvocable).toBe(false)
    expect(Object.keys(definition ?? {})).not.toContain('locator')
    expect(Object.keys(definition ?? {})).not.toContain('rank')
  })

  it('未知条目、取消、释放和缺失运行时都不会返回半截正文', async () => {
    const runtimeRoot = runtimeFixture()
    const provider = createPstackProvider({ runtimeRoot })
    expect(await provider.get({ locator: '不存在', name: 'pstack-nope' })).toBeUndefined()
    const controller = new AbortController(); controller.abort()
    await expect(provider.list({ signal: controller.signal })).rejects.toMatchObject({ name: 'AbortError' })
    await expect(provider.get({ locator: 'teach', name: 'pstack-teach' }, { signal: controller.signal })).rejects.toMatchObject({ name: 'AbortError' })
    provider.dispose()
    expect(await provider.list()).toEqual([])
    expect(await provider.get({ locator: 'teach', name: 'pstack-teach' })).toBeUndefined()
    expect(() => createPstackProvider({ runtimeRoot: path.join(runtimeRoot, '不存在') })).toThrow(/运行时清单不可用/)
  })

  it('读取失败或 frontmatter 无效时告警精确包含清单 id 与公开名称', async () => {
    const logger = { warn: vi.fn() }
    const runtimeRoot = runtimeFixture()
    const provider = createPstackProvider({ runtimeRoot, logger })
    const file = path.join(runtimeRoot, 'skills', 'teach', 'SKILL.md')
    fs.writeFileSync(file, ['---', 'name: wrong-name', 'description: x', '---', '', '正文'].join('\n'), 'utf8')
    expect(await provider.get({ locator: 'teach', name: 'pstack-teach' })).toBeUndefined()
    expect(logger.warn).toHaveBeenCalledTimes(1)
    expect(String(logger.warn.mock.calls[0]?.[0])).toContain('teach（pstack-teach）')
    logger.warn.mockClear()
    fs.rmSync(file)
    expect(await provider.get({ locator: 'teach', name: 'pstack-teach' })).toBeUndefined()
    expect(logger.warn).toHaveBeenCalledTimes(1)
    expect(String(logger.warn.mock.calls[0]?.[0])).toContain('teach（pstack-teach）')
  })

  it('日志只报告读取失败；空清单可表示候选已全部移除', async () => {
    const logger = { warn: vi.fn() }
    const runtimeRoot = runtimeFixture()
    const provider = createPstackProvider({ runtimeRoot, logger })
    expect(await provider.get({ name: 'pstack-nope', locator: 'teach' })).toMatchObject({ name: 'pstack-teach' })
    expect(await provider.get(null)).toBeUndefined()
    expect(logger.warn).not.toHaveBeenCalled()
    expect(await createPstackProvider({ runtimeRoot: runtimeFixture([]) }).list()).toEqual([])
  })
})
