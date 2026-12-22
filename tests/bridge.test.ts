import { afterEach, describe, expect, it, vi } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  DEFAULT_SUBAGENT_BACKEND, INTERRUPT_TOOL, MODELS_TOOL, ROLES_TOOL, SUBAGENT_TOOL, installNativeBridge,
  parseRolesArgs, parseSubagentArgs,
} from '../src/host/bridge/index.ts'
import { BridgeError, isRecord, type LoggerLike, type ToolDefinition, type ToolExecContext } from '../src/host/bridge/contracts.ts'
import { collectModelCatalogue, renderCatalogue, resolveAdvertisedRoute } from '../src/host/bridge/models.ts'
import { ROLE_FILE_VERSION, composeChildPrompt, loadRoleConfiguration, readUsableRoles, resetRoleRoutes, roleFilePath } from '../src/host/bridge/roles.ts'

const root = process.cwd()
const runtimeRoot = path.join(root, 'runtime')
const temporary: string[] = []
afterEach(() => { while (temporary.length > 0) fs.rmSync(temporary.pop() ?? '', { recursive: true, force: true }) })

function tempHome(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pstack-bridge-'))
  temporary.push(dir)
  return dir
}

function rec(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) throw new Error('expected object, got ' + String(value))
  return value
}

function array(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new Error('expected array')
  return value
}

function tool(registered: Map<string, ToolDefinition>, name: string): ToolDefinition {
  const found = registered.get(name)
  if (found === undefined) throw new Error('missing tool ' + name)
  return found
}

function llmFixture(overrides: Partial<{ listProviders: () => unknown; listModels: (p: string) => unknown; resolveModelInfo: (p: string, m: string) => unknown }> = {}) {
  const listProviders = vi.fn(() => overrides.listProviders ? overrides.listProviders() : [{ id: 'magpie', name: 'Magpie' }])
  const listModels = vi.fn((provider: string): unknown => overrides.listModels ? overrides.listModels(provider) : provider === 'magpie' ? [{ id: 'm1' }, { id: 'm2' }] : [])
  const resolveModelInfo = vi.fn((provider: string, model: string): unknown => overrides.resolveModelInfo ? overrides.resolveModelInfo(provider, model) : provider === 'magpie' && model === 'm1' ? { id: 'm1', reasoning: { efforts: [{ id: 'low' }, { id: 'high' }], defaultEffort: 'low' } } : { id: model })
  const resolveCallConfig = vi.fn(async (_route: unknown, _signal: AbortSignal) => undefined)
  const llm = { listProviders, listModels, resolveModelInfo, resolveCallConfig }
  return { llm, listProviders, listModels, resolveModelInfo, resolveCallConfig }
}

function subagentFixture() {
  // 真实 DSH 服务返回启动回执，kind='activation' 由调用它的工具自己包装。
  const startActivation = vi.fn(async (_spec: unknown): Promise<unknown> => ({ childId: 'child-id', name: 'pstack-child-1' }))
  const getProvider = vi.fn((name: string): unknown => name === 'spawn' ? { capabilities: { agentOptions: true } } : undefined)
  const resolveName = vi.fn(async (_parent: unknown, target: string): Promise<unknown> => target === 'missing' ? undefined : 'child-id')
  const interrupt = vi.fn((_target: string, _origin: unknown): unknown => true)
  return { getProvider, startActivation, resolveName, interrupt }
}

function install(options: {
  readonly home?: string
  readonly llm?: ReturnType<typeof llmFixture>
  readonly subagents?: ReturnType<typeof subagentFixture>
  readonly omitSubagents?: boolean
} = {}) {
  const registered = new Map<string, ToolDefinition>()
  const disposers: ReturnType<typeof vi.fn>[] = []
  const register = vi.fn((definition: ToolDefinition) => { registered.set(definition.name, definition); const dispose = vi.fn(); disposers.push(dispose); return dispose })
  const logger = { warn: vi.fn(), info: vi.fn() } satisfies LoggerLike
  const home = options.home ?? tempHome()
  const llm = options.llm ?? llmFixture()
  const subagents = options.subagents ?? subagentFixture()
  const release = installNativeBridge({ tools: { register }, llm: llm.llm, ...(options.omitSubagents ? {} : { subagents }), logger }, { runtimeRoot, dshHome: home, backend: 'spawn', logger })
  return { registered, register, disposers, logger, home, llm, subagents, release, tool: (name: string) => tool(registered, name) }
}

function exec(signal = new AbortController().signal, agent: unknown = { session: { id: 'parent-session' } }): ToolExecContext {
  return { signal, agent }
}

describe('原生桥注册与降级', () => {
  it('按实际服务注册四个工具，info 中文说明，释放时逐个调用 disposer', () => {
    const setup = install()
    expect([...setup.registered.keys()].sort()).toEqual([INTERRUPT_TOOL, MODELS_TOOL, ROLES_TOOL, SUBAGENT_TOOL].sort())
    expect(setup.register).toHaveBeenCalledTimes(4)
    expect(setup.logger.info.mock.calls.map(call => String(call[0])).join('')).toContain('原生工具桥已注册')
    setup.release()
    for (const disposer of setup.disposers) expect(disposer).toHaveBeenCalledTimes(1)
    setup.release()
    for (const disposer of setup.disposers) expect(disposer).toHaveBeenCalledTimes(1)
  })

  it('缺工具服务安全降级，缺 llm 仅保留 interrupt，缺子代理仍注册模型/角色', () => {
    const noToolsLogger = { warn: vi.fn(), info: vi.fn() }
    const release = installNativeBridge({ tools: {}, llm: llmFixture().llm, subagents: subagentFixture(), logger: noToolsLogger }, { runtimeRoot, dshHome: tempHome(), logger: noToolsLogger })
    expect(noToolsLogger.warn.mock.calls[0]?.[0]).toContain('原生工具桥未注册')
    release()
    const noLlm = install({ omitSubagents: true })
    expect(noLlm.registered.has(SUBAGENT_TOOL)).toBe(false)
    expect(noLlm.registered.has(INTERRUPT_TOOL)).toBe(false)
    expect(noLlm.registered.has(MODELS_TOOL)).toBe(true)
    expect(noLlm.registered.has(ROLES_TOOL)).toBe(true)
    const noSubagents = install({ omitSubagents: true, llm: llmFixture() })
    expect(noSubagents.registered.has(INTERRUPT_TOOL)).toBe(false)
    expect(noSubagents.registered.has(SUBAGENT_TOOL)).toBe(false)
    expect(noSubagents.registered.has(MODELS_TOOL)).toBe(true)
  })

  it('有子代理但缺 llm 时只注册 interrupt，并说明 subagent 未注册原因', () => {
    const registered = new Map<string, ToolDefinition>()
    const register = vi.fn((definition: ToolDefinition) => { registered.set(definition.name, definition); return vi.fn() })
    const logger = { warn: vi.fn(), info: vi.fn() }
    const release = installNativeBridge({ tools: { register }, subagents: subagentFixture(), logger }, { runtimeRoot, dshHome: tempHome(), logger })
    expect([...registered.keys()]).toEqual([INTERRUPT_TOOL])
    expect(registered.has(SUBAGENT_TOOL)).toBe(false)
    expect(logger.warn.mock.calls.map(call => String(call[0])).join('')).toContain('pstack_subagent 未注册')
    release()
  })

  it('单个工具注册抛错不阻断其它工具，成功日志只列真正已注册的名字', () => {
    const registered = new Map<string, ToolDefinition>()
    const disposers: ReturnType<typeof vi.fn>[] = []
    const register = vi.fn((definition: ToolDefinition) => {
      if (definition.name === MODELS_TOOL) throw new Error('duplicate tool name')
      registered.set(definition.name, definition)
      const dispose = vi.fn()
      disposers.push(dispose)
      return dispose
    })
    const logger = { warn: vi.fn(), info: vi.fn() }
    const release = installNativeBridge({ tools: { register }, llm: llmFixture().llm, subagents: subagentFixture(), logger }, { runtimeRoot, dshHome: tempHome(), logger })
    expect([...registered.keys()].sort()).toEqual([INTERRUPT_TOOL, ROLES_TOOL, SUBAGENT_TOOL].sort())
    const warnings = logger.warn.mock.calls.map(call => String(call[0])).join('\n')
    expect(warnings).toContain('pstack_models 未注册')
    expect(warnings).toContain('duplicate tool name')
    const info = logger.info.mock.calls.map(call => String(call[0])).join('')
    expect(info).toContain(ROLES_TOOL)
    expect(info).toContain(INTERRUPT_TOOL)
    expect(info).toContain(SUBAGENT_TOOL)
    expect(info).not.toContain(MODELS_TOOL)
    release()
    for (const disposer of disposers) expect(disposer).toHaveBeenCalledTimes(1)
  })
})

describe('pstack_models 实时目录', () => {
  it('列出 provider、模型、推理强度与默认值，文本渲染保持真实 token', async () => {
    const setup = install()
    const def = setup.tool(MODELS_TOOL)
    const result = await def.execute({}, exec())
    expect(result).toMatchObject({ ok: true, providers: [{ provider: 'magpie', name: 'Magpie', models: [{ provider: 'magpie', id: 'm1', efforts: ['low', 'high'], defaultEffort: 'low' }, { provider: 'magpie', id: 'm2', efforts: [] }] }] })
    const text = renderCatalogue(result)
    expect(text).toContain('magpie（Magpie）')
    expect(text).toContain('m1 — 推理强度：low、high；默认：low')
    expect(def.output.render({}, result)[0]?.text).toContain('m2')
    const filtered = await def.execute({ provider: 'magpie' }, exec())
    expect(rec(filtered).providerFilter).toBe('magpie')
    expect(rec(await def.execute(undefined, exec())).ok).toBe(true)
    const bad = rec(await def.execute({ provider: 'magpie', extra: true }, exec()))
    expect(bad).toMatchObject({ ok: false, error: { code: 'INVALID_ARGS' } })
  })

  it('单个 provider/model 发现失败被隔离，其余目录仍返回；空目录不伪造模型', async () => {
    const llm = llmFixture({
      listProviders: () => [{ id: 'good', name: 'Good' }, { id: 'broken', name: 'Broken' }, { id: 'empty', name: 'Empty' }],
      listModels: provider => {
        if (provider === 'broken') throw new Error('credential backend unavailable')
        if (provider === 'empty') return []
        return [{ id: 'ok-model' }, { id: 'bad-model' }]
      },
      resolveModelInfo: (_provider, model) => {
        if (model === 'bad-model') throw new Error('model metadata failed')
        return { id: model, reasoning: { efforts: [{ id: 'medium' }] } }
      },
    })
    const setup = install({ llm })
    const result = await setup.tool(MODELS_TOOL).execute({}, exec())
    expect(result).toMatchObject({ ok: true, providers: [
      { provider: 'good', models: [{ id: 'ok-model', efforts: ['medium'] }, { id: 'bad-model', error: 'model metadata failed' }] },
      { provider: 'broken', models: [], error: 'credential backend unavailable' },
      { provider: 'empty', models: [] },
    ] })
    const text = renderCatalogue(result)
    expect(text).toContain('模型发现失败：credential backend unavailable')
    expect(text).toContain('解析失败：model metadata failed')
    expect(text).toContain('empty（Empty）\n  没有可用模型')
  })

  it('listProviders 抛错或返回非数组时返回结构化错误，不暴露调用失败为成功空表', async () => {
    for (const broken of [true, false]) {
      const llm = llmFixture({ listProviders: () => { if (broken) throw new Error('registry offline'); return 'not-an-array' } })
      const setup = install({ llm })
      const result = await setup.tool(MODELS_TOOL).execute({}, exec())
      expect(result).toMatchObject({ ok: false, error: broken ? { code: 'MODELS_UNAVAILABLE', message: '无法读取当前模型目录：registry offline' } : { code: 'MODELS_INVALID' } })
    }
  })

  it('resolveAdvertisedRoute 只接受实际声明的 provider/model/effort，并通过 resolveCallConfig 预检', async () => {
    const llm = llmFixture()
    const signal = new AbortController().signal
    await expect(resolveAdvertisedRoute(llm.llm, { provider: 'missing', model: 'm1' }, signal)).rejects.toMatchObject({ code: 'MODEL_PROVIDER_NOT_FOUND' })
    await expect(resolveAdvertisedRoute(llm.llm, { provider: 'magpie', model: 'missing' }, signal)).rejects.toMatchObject({ code: 'MODEL_NOT_FOUND' })
    await expect(resolveAdvertisedRoute(llm.llm, { provider: 'magpie', model: 'm2', reasoningEffort: 'high' }, signal)).rejects.toMatchObject({ code: 'EFFORT_NOT_ADVERTISED' })
    const route = await resolveAdvertisedRoute(llm.llm, { provider: 'magpie', model: 'm1', reasoningEffort: 'high' }, signal)
    expect(route).toMatchObject({ provider: 'magpie', id: 'm1', defaultEffort: 'low' })
    expect(llm.resolveCallConfig).toHaveBeenCalledWith({ provider: 'magpie', model: 'm1', reasoningEffort: 'high' }, signal)
    const aborted = new AbortController(); aborted.abort()
    await expect(collectModelCatalogue(llm.llm, undefined, aborted.signal)).rejects.toMatchObject({ code: 'ABORTED' })
  })
})

describe('pstack_roles 角色路由存储', () => {
  it('初始继承、set 验证并持久化、list 显示路由、reset 清除；不读取密钥', async () => {
    const setup = install()
    const def = setup.tool(ROLES_TOOL)
    const initial = rec(await def.execute({}, exec()))
    expect(initial.ok).toBe(true)
    expect(initial.path).toBe(roleFilePath(setup.home))
    expect(array(initial.roles)).toEqual([
      { id: 'poteto-agent', title: '实现与编码', summary: expect.any(String), configured: false },
      { id: 'comment-sicko', title: '评论审查', summary: expect.any(String), configured: false },
    ])
    expect(fs.existsSync(roleFilePath(setup.home))).toBe(false)
    const invalidModel = rec(await def.execute({ action: 'set', role: 'poteto-agent', provider: 'magpie', model: 'missing' }, exec()))
    expect(invalidModel).toMatchObject({ ok: false, error: { code: 'MODEL_NOT_FOUND' } })
    expect(fs.existsSync(roleFilePath(setup.home))).toBe(false)
    const invalidEffort = rec(await def.execute({ action: 'set', role: 'poteto-agent', provider: 'magpie', model: 'm2', reasoning_effort: 'high' }, exec()))
    expect(invalidEffort).toMatchObject({ ok: false, error: { code: 'EFFORT_NOT_ADVERTISED' } })
    const saved = rec(await def.execute({ action: 'set', role: 'poteto-agent', provider: 'magpie', model: 'm1', reasoning_effort: 'high' }, exec()))
    expect(saved).toMatchObject({ ok: true, action: 'set' })
    expect(array(saved.roles)[0]).toMatchObject({ id: 'poteto-agent', configured: true, route: { provider: 'magpie', model: 'm1', reasoningEffort: 'high' } })
    const disk = JSON.parse(fs.readFileSync(roleFilePath(setup.home), 'utf8'))
    expect(disk).toEqual({ version: ROLE_FILE_VERSION, roles: { 'poteto-agent': { provider: 'magpie', model: 'm1', reasoningEffort: 'high' } } })
    expect(fs.readFileSync(roleFilePath(setup.home), 'utf8')).not.toMatch(/api.?key|token|secret/iu)
    expect(loadRoleConfiguration(setup.home).roles['poteto-agent']?.model).toBe('m1')
    setup.llm.resolveCallConfig.mockClear()
    const reset = rec(await def.execute({ action: 'reset', role: 'poteto-agent' }, exec()))
    expect(reset).toMatchObject({ ok: true, action: 'reset' })
    expect(array(reset.roles)[0]).toMatchObject({ configured: false })
    expect(JSON.parse(fs.readFileSync(roleFilePath(setup.home), 'utf8')).roles).toEqual({})
  })

  it('reset all 清空全部角色；无文件 reset 幂等，不创建空文件', async () => {
    const setup = install()
    const def = setup.tool(ROLES_TOOL)
    await def.execute({ action: 'set', role: 'poteto-agent', provider: 'magpie', model: 'm1' }, exec())
    await def.execute({ action: 'set', role: 'comment-sicko', provider: 'magpie', model: 'm2' }, exec())
    expect(Object.keys(readUsableRoles(setup.home))).toHaveLength(2)
    const cleared = rec(await def.execute({ action: 'reset', all: true }, exec()))
    expect(cleared).toMatchObject({ ok: true })
    expect(array(cleared.roles).every(item => rec(item).configured === false)).toBe(true)
    const home = tempHome()
    const empty = resetRoleRoutes(home, 'poteto-agent')
    expect(empty.roles).toEqual({})
    expect(fs.existsSync(roleFilePath(home))).toBe(false)
  })

  it('拒绝损坏、错误版本、未知角色/字段的现有文件并保持原字节；未知角色不静默丢弃', async () => {
    for (const original of ['{broken', JSON.stringify({ version: 99, roles: {} }), JSON.stringify({ version: 1, roles: { stranger: { provider: 'magpie', model: 'm1' } } }), JSON.stringify({ version: 1, roles: { 'poteto-agent': { provider: 'magpie', model: 'm1', extra: 'keep' } } })]) {
      const home = tempHome()
      fs.mkdirSync(path.dirname(roleFilePath(home)), { recursive: true })
      fs.writeFileSync(roleFilePath(home), original, 'utf8')
      const setup = install({ home })
      const result = rec(await setup.tool(ROLES_TOOL).execute({ action: 'set', role: 'poteto-agent', provider: 'magpie', model: 'm1' }, exec()))
      expect(result).toMatchObject({ ok: false, error: { code: 'ROLE_FILE_INVALID' } })
      expect(fs.readFileSync(roleFilePath(home), 'utf8')).toBe(original)
      const listed = rec(await setup.tool(ROLES_TOOL).execute({ action: 'list' }, exec()))
      expect(listed).toMatchObject({ ok: false, error: { code: 'ROLE_FILE_INVALID' } })
      expect(() => readUsableRoles(home)).toThrowError(BridgeError)
    }
  })

  it('输入校验严格：list/set/reset 非法组合返回中文错误', async () => {
    const setup = install()
    const def = setup.tool(ROLES_TOOL)
    for (const args of [{ action: 'delete' }, { action: 'list', role: 'poteto-agent' }, { action: 'set', role: 'poteto-agent' }, { action: 'set', role: 'poteto-agent', provider: 'magpie' }, { action: 'set', role: 'unknown', provider: 'magpie', model: 'm1' }, { action: 'reset' }, { action: 'reset', role: 'poteto-agent', all: true }, { action: 'reset', all: false }, { action: 'list', extra: 1 }]) {
      const result = rec(await def.execute(args, exec()))
      expect(result, JSON.stringify(args)).toMatchObject({ ok: false, error: { code: 'INVALID_ARGS' } })
    }
    expect(() => parseRolesArgs({ action: 'set', role: 'comment-sicko', provider: 'magpie', model: 'm1' })).not.toThrow()
  })
})

describe('pstack_subagent 与 pstack_interrupt', () => {
  it('严格解析委派参数，拒绝 Cursor 字段和不成对路由', () => {
    expect(parseSubagentArgs({ description: '实现功能', prompt: '  做任务  ' })).toMatchObject({ role: 'general', prompt: '做任务' })
    for (const args of [null, [], {}, { description: 'x' }, { prompt: 'x' }, { description: 'x', prompt: 'y', subagent_type: 'poteto-agent' }, { description: 'x', prompt: 'y', run_in_background: true }, { description: 'x', prompt: 'y', role: 'readonly' }, { description: 'x', prompt: 'y', provider: 'magpie' }, { description: 'x', prompt: 'y', model: 'm1' }, { description: 'x', prompt: 'y', reasoning_effort: 'high' }, { description: 'x', prompt: 'y', name: 'lead' }, { description: 'x', prompt: 'y', name: 'Bad Name' }, { description: 'x', prompt: 'y', provider: '' , model: 'm1' }, { description: 'x'.repeat(241), prompt: 'y' }]) {
      expect(() => parseSubagentArgs(args), JSON.stringify(args)).toThrowError(BridgeError)
    }
  })

  it('显式路由走实时目录预检，真实 startActivation 携带完整 brief、角色与正确 agentOptions', async () => {
    const setup = install()
    const result = await setup.tool(SUBAGENT_TOOL).execute({ description: '实现登录修复', prompt: '只修改 src/login.ts 并运行测试', role: 'poteto-agent', name: 'coder', provider: 'magpie', model: 'm1', reasoning_effort: 'high' }, exec())
    expect(result).toEqual({ kind: 'activation', name: 'pstack-child-1' })
    expect(setup.llm.resolveCallConfig).toHaveBeenCalledWith({ provider: 'magpie', model: 'm1', reasoningEffort: 'high' }, expect.any(AbortSignal))
    const subagents = setup.subagents
    expect(subagents.startActivation).toHaveBeenCalledTimes(1)
    const spec = rec(subagents.startActivation.mock.calls[0]?.[0])
    expect(spec).toMatchObject({ provider: DEFAULT_SUBAGENT_BACKEND, label: '实现登录修复', delivery: 'parent', name: 'coder', agentOptions: { provider: 'magpie', model: 'm1', reasoningEffort: 'high' } })
    expect(spec).not.toHaveProperty('subagent_type')
    expect(spec).not.toHaveProperty('role')
    expect(spec).not.toHaveProperty('runInBackground')
    expect(rec(spec.parent)).toMatchObject({ session: { id: 'parent-session' } })
    const blocks = array(spec.prompt)
    expect(blocks).toHaveLength(1)
    const text = String(rec(blocks[0]).text)
    expect(text).toContain('角色职责（pstack 适配）')
    expect(text).toContain('poteto-agent')
    expect(text).toContain('只修改 src/login.ts 并运行测试')
    expect(text).not.toContain('.cursor')
    expect(text).not.toContain('poteto-mode')
    expect(text).not.toContain('skill 工具')
    const rendered = setup.tool(SUBAGENT_TOOL).output.render({}, result)[0]?.text
    expect(rendered).toContain('pstack-child-1')
  })

  it('未配置且未显式指定时继承父路由，不带 agentOptions；通用角色 prompt 原样', async () => {
    const setup = install()
    await setup.tool(SUBAGENT_TOOL).execute({ description: '独立调研', prompt: '  阅读给定文件后报告  ' }, exec())
    const subagents = setup.subagents
    const spec = rec(subagents.startActivation.mock.calls[0]?.[0])
    expect(spec).not.toHaveProperty('agentOptions')
    expect(spec).not.toHaveProperty('name')
    expect(rec(array(spec.prompt)[0]).text).toBe('阅读给定文件后报告')
    expect(setup.llm.resolveCallConfig).not.toHaveBeenCalled()
  })

  it('角色持久配置提供默认路由，显式参数覆盖它，且显式覆盖不改磁盘配置', async () => {
    const setup = install()
    const roles = setup.tool(ROLES_TOOL)
    await roles.execute({ action: 'set', role: 'comment-sicko', provider: 'magpie', model: 'm2' }, exec())
    const subagents = setup.subagents
    await setup.tool(SUBAGENT_TOOL).execute({ description: '评论审查', prompt: '审查这次 diff 的注释', role: 'comment-sicko' }, exec())
    const configured = rec(subagents.startActivation.mock.calls[0]?.[0])
    expect(configured.agentOptions).toEqual({ provider: 'magpie', model: 'm2' })
    const text = String(rec(array(configured.prompt)[0]).text)
    expect(text).toContain('好……哈哈哈……好！')
    expect(text).toContain('DSH 委托边界')
    expect(text).toContain('不自动加载 pstack 技能')
    expect(text).toContain('审查这次 diff 的注释')
    await setup.tool(SUBAGENT_TOOL).execute({ description: '改用强模型', prompt: '审查', role: 'comment-sicko', provider: 'magpie', model: 'm1', reasoning_effort: 'high' }, exec())
    const explicit = rec(subagents.startActivation.mock.calls[1]?.[0])
    expect(explicit.agentOptions).toEqual({ provider: 'magpie', model: 'm1', reasoningEffort: 'high' })
    expect(readUsableRoles(setup.home)['comment-sicko']).toEqual({ provider: 'magpie', model: 'm2' })
  })

  it('配置损坏阻塞该角色委派，不静默回退父模型；显式路由的通用代理仍可启动', async () => {
    const home = tempHome()
    fs.mkdirSync(path.dirname(roleFilePath(home)), { recursive: true })
    const corrupt = '{this is not json'
    fs.writeFileSync(roleFilePath(home), corrupt, 'utf8')
    const setup = install({ home })
    const subagents = setup.subagents
    await expect(setup.tool(SUBAGENT_TOOL).execute({ description: '实现', prompt: '任务', role: 'poteto-agent' }, exec())).rejects.toMatchObject({ code: 'ROLE_FILE_INVALID' })
    expect(subagents.startActivation).not.toHaveBeenCalled()
    expect(fs.readFileSync(roleFilePath(home), 'utf8')).toBe(corrupt)
    const ok = await setup.tool(SUBAGENT_TOOL).execute({ description: '独立代理', prompt: '任务' }, exec())
    expect(ok).toEqual({ kind: 'activation', name: 'pstack-child-1' })
  })

  it('配置了不可用模型时在启动前失败；无效 effort 同理', async () => {
    const home = tempHome()
    fs.mkdirSync(path.dirname(roleFilePath(home)), { recursive: true })
    fs.writeFileSync(roleFilePath(home), JSON.stringify({ version: 1, roles: { 'poteto-agent': { provider: 'magpie', model: 'gone' } } }), 'utf8')
    const setup = install({ home })
    await expect(setup.tool(SUBAGENT_TOOL).execute({ description: '实现', prompt: '任务', role: 'poteto-agent' }, exec())).rejects.toMatchObject({ code: 'MODEL_NOT_FOUND' })
    await expect(setup.tool(SUBAGENT_TOOL).execute({ description: '实现', prompt: '任务', provider: 'magpie', model: 'm2', reasoning_effort: 'high' }, exec())).rejects.toMatchObject({ code: 'EFFORT_NOT_ADVERTISED' })
    expect(setup.subagents.startActivation).not.toHaveBeenCalled()
  })

  it('后端缺失、不支持路由覆盖时拒绝启动；继承路由不需要覆盖能力', async () => {
    const missing = install({ subagents: { ...subagentFixture(), getProvider: vi.fn(() => undefined) } })
    await expect(missing.tool(SUBAGENT_TOOL).execute({ description: '实现', prompt: '任务' }, exec())).rejects.toMatchObject({ code: 'SUBAGENT_BACKEND_MISSING' })
    expect(missing.subagents.startActivation).not.toHaveBeenCalled()
    const noRoute = install({ subagents: { ...subagentFixture(), getProvider: vi.fn(() => ({ capabilities: { agentOptions: false } })) } })
    await expect(noRoute.tool(SUBAGENT_TOOL).execute({ description: '实现', prompt: '任务', provider: 'magpie', model: 'm1' }, exec())).rejects.toMatchObject({ code: 'ROUTE_OVERRIDE_UNSUPPORTED' })
    expect(noRoute.subagents.startActivation).not.toHaveBeenCalled()
    const inherited = await noRoute.tool(SUBAGENT_TOOL).execute({ description: '实现', prompt: '任务' }, exec())
    expect(inherited).toEqual({ kind: 'activation', name: 'pstack-child-1' })
  })

  it('启动异常、取消、缺少回执或名称不会假报成功；真实回执形状可归一化；AbortSignal 原样交给真实服务', async () => {
    const failing = install({ subagents: { ...subagentFixture(), startActivation: vi.fn(async () => { throw new Error('quota exhausted') }) } })
    await expect(failing.tool(SUBAGENT_TOOL).execute({ description: '实现', prompt: '任务' }, exec())).rejects.toMatchObject({ code: 'SUBAGENT_START_FAILED' })
    for (const malformed of [null, {}, { name: '   ' }, { kind: 'activation' }]) {
      const invalid = install({ subagents: { ...subagentFixture(), startActivation: vi.fn(async () => malformed) } })
      await expect(invalid.tool(SUBAGENT_TOOL).execute({ description: '实现', prompt: '任务' }, exec())).rejects.toMatchObject({ code: 'SUBAGENT_RESULT_INVALID' })
    }
    const receiptOnly = install({ subagents: { ...subagentFixture(), startActivation: vi.fn(async () => ({ childId: 'child-42', name: 'coder-42', result: Promise.resolve('ok'), dispose: vi.fn() })) } })
    await expect(receiptOnly.tool(SUBAGENT_TOOL).execute({ description: '实现', prompt: '任务' }, exec())).resolves.toEqual({ kind: 'activation', name: 'coder-42' })
    const setup = install()
    const aborted = new AbortController(); aborted.abort()
    await expect(setup.tool(SUBAGENT_TOOL).execute({ description: '实现', prompt: '任务' }, exec(aborted.signal))).rejects.toMatchObject({ code: 'ABORTED' })
    expect(setup.subagents.startActivation).not.toHaveBeenCalled()
    const live = new AbortController()
    await setup.tool(SUBAGENT_TOOL).execute({ description: '实现', prompt: '任务' }, exec(live.signal))
    const spec = rec(setup.subagents.startActivation.mock.calls[0]?.[0])
    expect(spec.signal).toBe(live.signal)
  })

  it('pstack_interrupt 按名字解析后发出停止请求，返回 accepted；找不到不调用 interrupt', async () => {
    const setup = install()
    const subagents = setup.subagents
    const parent = { session: { id: 'parent' } }
    const result = await setup.tool(INTERRUPT_TOOL).execute({ agent: 'coder' }, exec(undefined, parent))
    expect(result).toEqual({ accepted: true })
    expect(subagents.resolveName).toHaveBeenCalledWith(parent, 'coder', expect.any(AbortSignal))
    expect(subagents.interrupt).toHaveBeenCalledWith('child-id', { kind: 'ancestor', agent: parent })
    await expect(setup.tool(INTERRUPT_TOOL).execute({ agent: 'missing' }, exec())).rejects.toMatchObject({ code: 'SUBAGENT_NOT_FOUND' })
    expect(subagents.interrupt).toHaveBeenCalledTimes(1)
    await expect(setup.tool(INTERRUPT_TOOL).execute({ agent: 'coder', force: true }, exec())).rejects.toMatchObject({ code: 'INVALID_ARGS' })
    await expect(setup.tool(INTERRUPT_TOOL).execute({}, exec())).rejects.toMatchObject({ code: 'INVALID_ARGS' })
  })

  it('角色提示是 DSH 安全适配文本，不包含 Cursor 路径或自动加载体', () => {
    const poteto = composeChildPrompt('poteto-agent', '修复边界', runtimeRoot)
    expect(poteto).toContain('poteto-agent')
    expect(poteto).toContain('修复边界')
    expect(poteto).not.toContain('.cursor')
    expect(poteto).not.toContain('在做任何工作之前\n完整阅读')
    const comment = composeChildPrompt('comment-sicko', '只看这次差异', runtimeRoot)
    expect(comment.indexOf('好……哈哈哈……好！')).toBeGreaterThan(0)
    expect(comment).toContain('只看这次差异')
    expect(comment).toContain('只有父任务明确要求')
    expect(composeChildPrompt('general', '  独立任务  ', runtimeRoot)).toBe('独立任务')
  })
})
