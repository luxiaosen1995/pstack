import { describe, expect, it, vi } from 'vitest'
import path from 'node:path'
import { createPstackProvider, PROVIDER_NAME, PSTACK_SKILL_RANK } from '../src/host/provider.ts'

const runtimeRoot = path.join(process.cwd(), 'runtime')

describe('pstack SkillProvider 按需加载', () => {
  it('list 返回全部仅用户可调用条目，不读取正文', async () => {
    const provider = createPstackProvider({ runtimeRoot })
    const candidates = await provider.list()
    expect(provider.name).toBe(PROVIDER_NAME)
    expect(candidates).toHaveLength(60)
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
    expect(candidates.find(candidate => candidate.name === 'pstack-statechart')?.metadata).toMatchObject({ externalTools: 'TLC 或 Lean 4' })
    expect(candidates.find(candidate => candidate.name === 'pstack-teach')?.metadata).toMatchObject({ externalTools: '图像生成（部分场景）' })
    expect(candidates.find(candidate => candidate.name === 'pstack-bro')?.metadata).not.toHaveProperty('externalTools')
  })

  it('get 才读取选中的正文，返回规范定义与资源目录', async () => {
    const provider = createPstackProvider({ runtimeRoot })
    const candidates = await provider.list()
    const teach = candidates.find(candidate => candidate.name === 'pstack-teach')!
    expect(provider.stats.getCalls).toBe(0)
    const definition = await provider.get(teach)
    expect(provider.stats.getCalls).toBe(1)
    expect(definition?.name).toBe('pstack-teach')
    expect(definition?.content).toContain('## DSH 运行约定')
    expect(definition?.content).toContain('](../how/SKILL.md)')
    expect(definition?.content).not.toMatch(/^---/)
    expect(definition?.resourceBase.kind).toBe('directory')
    expect(definition?.path).toBe(path.join(runtimeRoot, 'skills', 'teach', 'SKILL.md'))
    expect(definition?.invocation.modelInvocable).toBe(false)
    expect(Object.keys(definition ?? {})).not.toContain('locator')
    expect(Object.keys(definition ?? {})).not.toContain('rank')
  })

  it('未知条目、取消、释放和缺失运行时都不会返回半截正文', async () => {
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

  it('日志只报告读取失败，不把错误吞成空正文', async () => {
    const logger = { warn: vi.fn() }
    const provider = createPstackProvider({ runtimeRoot, logger })
    // 候选的名字和 locator 不匹配时仍按 locator 解析；只有存在于清单的 id 才会触发读取。
    expect(await provider.get({ name: 'pstack-nope', locator: 'teach' })).toMatchObject({ name: 'pstack-teach' })
    expect(await provider.get(null)).toBeUndefined()
    expect(logger.warn).not.toHaveBeenCalled()
  })
})
