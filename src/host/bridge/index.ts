import { BridgeError, errorResult, isRecord, jsonText, nonEmpty, textOutput, type BridgeRecord, type LoggerLike, type ToolDefinition, type ToolExecContext, type ToolsRegistry } from './contracts.ts'
import { CATALOGUE_SCHEMA, collectModelCatalogue, renderCatalogue, resolveAdvertisedRoute, type LlmFace } from './models.ts'
import { ROLE_DEFINITIONS, ROLES_OUTPUT_SCHEMA, composeChildPrompt, configuredRoleRoute, isRoleId, loadRoleConfiguration, resetRoleRoutes, resolveDshHome, saveRoleRoute, type RoleId, type RoleRoute } from './roles.ts'

export const SUBAGENT_TOOL = 'pstack_subagent'
export const INTERRUPT_TOOL = 'pstack_interrupt'
export const MODELS_TOOL = 'pstack_models'
export const ROLES_TOOL = 'pstack_roles'
export const DEFAULT_SUBAGENT_BACKEND = 'spawn'

export interface SubagentsFace {
  getProvider?(name: string): unknown
  startActivation(spec: BridgeRecord): unknown
  resolveName?(parent: unknown, target: string, signal: AbortSignal): unknown
  interrupt?(target: string, origin: BridgeRecord): unknown
}

function method(value: unknown, key: string): ((...args: unknown[]) => unknown) | undefined {
  if (!isRecord(value)) return undefined
  const candidate = value[key]
  if (typeof candidate !== 'function') return undefined
  return (...args: unknown[]) => Reflect.apply(candidate, value, args)
}

export function readToolsRegistry(value: unknown): ToolsRegistry | undefined {
  const register = method(value, 'register')
  return register === undefined ? undefined : { register: definition => register(definition) }
}

export function readLlmFace(value: unknown): LlmFace | undefined {
  const listProviders = method(value, 'listProviders')
  const listModels = method(value, 'listModels')
  const resolveModelInfo = method(value, 'resolveModelInfo')
  if (listProviders === undefined || listModels === undefined || resolveModelInfo === undefined) return undefined
  const resolveCallConfig = method(value, 'resolveCallConfig')
  return {
    listProviders: () => listProviders(),
    listModels: provider => listModels(provider),
    resolveModelInfo: (provider, model, signal) => resolveModelInfo(provider, model, signal),
    ...(resolveCallConfig === undefined ? {} : { resolveCallConfig: (route, signal) => resolveCallConfig(route, signal) }),
  }
}

export function readSubagentsFace(value: unknown): SubagentsFace | undefined {
  const startActivation = method(value, 'startActivation')
  if (startActivation === undefined) return undefined
  const getProvider = method(value, 'getProvider')
  const resolveName = method(value, 'resolveName')
  const interrupt = method(value, 'interrupt')
  return {
    ...(getProvider === undefined ? {} : { getProvider: name => getProvider(name) }),
    startActivation: spec => startActivation(spec),
    ...(resolveName === undefined ? {} : { resolveName: (parent, target, signal) => resolveName(parent, target, signal) }),
    ...(interrupt === undefined ? {} : { interrupt: (target, origin) => interrupt(target, origin) }),
  }
}

export interface SubagentRequest {
  readonly description: string
  readonly prompt: string
  readonly role: RoleId | 'general'
  readonly name?: string
  readonly explicitRoute?: RoleRoute
}

function rejectUnknown(args: BridgeRecord, allowed: readonly string[], tool: string): void {
  for (const key of Object.keys(args)) {
    if (!allowed.includes(key)) throw new BridgeError('INVALID_ARGS', tool + ' 不接受参数「' + key + '」')
  }
}

function optionalString(args: BridgeRecord, key: string, tool: string): string | undefined {
  const raw = args[key]
  if (raw === undefined) return undefined
  const value = nonEmpty(raw)
  if (value === undefined) throw new BridgeError('INVALID_ARGS', tool + ' 的 ' + key + ' 必须是非空字符串')
  return value
}

export function parseSubagentArgs(rawArgs: unknown): SubagentRequest {
  if (!isRecord(rawArgs)) throw new BridgeError('INVALID_ARGS', SUBAGENT_TOOL + ' 需要对象参数')
  rejectUnknown(rawArgs, ['description', 'prompt', 'role', 'name', 'provider', 'model', 'reasoning_effort'], SUBAGENT_TOOL)
  const description = optionalString(rawArgs, 'description', SUBAGENT_TOOL)
  const prompt = optionalString(rawArgs, 'prompt', SUBAGENT_TOOL)
  if (description === undefined || prompt === undefined) throw new BridgeError('INVALID_ARGS', SUBAGENT_TOOL + ' 需要非空 description 与 prompt')
  if (description.length > 240) throw new BridgeError('INVALID_ARGS', 'description 过长，请控制在 240 个字符以内')
  let role: RoleId | 'general' = 'general'
  if (rawArgs.role !== undefined) {
    if (rawArgs.role === 'general' || isRoleId(rawArgs.role)) role = rawArgs.role
    else throw new BridgeError('INVALID_ARGS', '未知 role「' + String(rawArgs.role) + '」；可选 general、poteto-agent、comment-sicko')
  }
  const name = optionalString(rawArgs, 'name', SUBAGENT_TOOL)
  if (name !== undefined && (!/^[a-z][a-z0-9-]{0,31}$/u.test(name) || name === 'lead')) throw new BridgeError('INVALID_ARGS', 'name 必须是 1–32 位小写字母、数字或连字符，以字母开头，且不能叫 lead')
  const provider = optionalString(rawArgs, 'provider', SUBAGENT_TOOL)
  const model = optionalString(rawArgs, 'model', SUBAGENT_TOOL)
  const reasoningEffort = optionalString(rawArgs, 'reasoning_effort', SUBAGENT_TOOL)
  if ((provider === undefined) !== (model === undefined)) throw new BridgeError('INVALID_ARGS', 'provider 与 model 必须成对提供，或同时省略')
  if (reasoningEffort !== undefined && (provider === undefined || model === undefined)) throw new BridgeError('INVALID_ARGS', 'reasoning_effort 需要同时提供 provider 与 model')
  return {
    description, prompt, role,
    ...(name === undefined ? {} : { name }),
    ...(provider === undefined || model === undefined ? {} : { explicitRoute: { provider, model, ...(reasoningEffort === undefined ? {} : { reasoningEffort }) } }),
  }
}

export interface SubagentEnvironment {
  readonly subagents: SubagentsFace
  readonly llm: LlmFace
  readonly runtimeRoot: string
  readonly dshHome: string
  readonly backend?: string
}

function backendAvailable(subagents: SubagentsFace, backend: string, needsRoute: boolean): void {
  if (subagents.getProvider === undefined) return
  const provider = subagents.getProvider(backend)
  if (provider === undefined) throw new BridgeError('SUBAGENT_BACKEND_MISSING', '当前部署没有注册子代理后端「' + backend + '」，无法启动子代理。')
  if (needsRoute && isRecord(provider) && isRecord(provider.capabilities) && provider.capabilities.agentOptions === false) {
    throw new BridgeError('ROUTE_OVERRIDE_UNSUPPORTED', '子代理后端「' + backend + '」不支持模型路由覆盖；请省略 provider/model 以继承父会话，或选择支持路由的后端。')
  }
}

async function routeFor(request: SubagentRequest, environment: SubagentEnvironment, signal: AbortSignal): Promise<RoleRoute | undefined> {
  let requested: RoleRoute | undefined = request.explicitRoute
  if (requested === undefined && request.role !== 'general') requested = configuredRoleRoute(environment.dshHome, request.role)
  if (requested === undefined) return undefined
  await resolveAdvertisedRoute(environment.llm, requested, signal)
  return requested
}

export const SUBAGENT_OUTPUT_SCHEMA: BridgeRecord = {
  type: 'object', additionalProperties: false, required: ['kind', 'name'],
  properties: { kind: { type: 'string', const: 'activation' }, name: { type: 'string' } },
}

function renderActivation(value: unknown): string {
  if (isRecord(value) && typeof value.name === 'string') return '已启动子代理：' + value.name + '。完成后会收到通知；可用 list_agents 查看、send_message 跟进或 pstack_interrupt 请求停止。'
  return '子代理启动结果格式无效'
}

export function createSubagentTool(environment: SubagentEnvironment): ToolDefinition {
  return {
    name: SUBAGENT_TOOL,
    host: 'independent',
    description: [
      '把一个自包含任务委派给真实 DSH 子代理，立即返回 activation 名称，不等待结果。',
      '必须给 description 与 prompt；可选 role=general、poteto-agent 或 comment-sicko。角色职责写进子代理 prompt，不自动加载任何 pstack 技能。',
      '可选 name 供 list_agents/send_message 引用。提供模型路由时 provider 与 model 必须成对，reasoning_effort 还必须由该模型声明；省略时使用 pstack_roles 的同角色配置，没有配置则继承父会话。先用 pstack_models 查看实时目录。',
      '这是 pstack 的委派路径，不使用 Cursor 的 subagent_type、run_in_background、readonly、isolation 或 resume 字段。',
    ].join('\n'),
    parameters: {
      type: 'object', additionalProperties: false, required: ['description', 'prompt'],
      properties: {
        description: { type: 'string', description: '3–5 个词的简短任务说明，用于界面展示。' },
        prompt: { type: 'string', description: '完整、自包含的任务正文；子代理不继承当前对话，请写清范围、可用路径和预期结果。' },
        role: { type: 'string', enum: ['general', 'poteto-agent', 'comment-sicko'], description: '可选职责。默认 general；角色不是 DSH preset，也不授权自动读取技能。' },
        name: { type: 'string', description: '可选子代理名，1–32 位小写字母、数字或连字符，父代理内唯一且不能为 lead。' },
        provider: { type: 'string', description: '可选模型提供方 id，须与 model 成对；来自 pstack_models。' },
        model: { type: 'string', description: '可选模型 id，须与 provider 成对；来自 pstack_models。' },
        reasoning_effort: { type: 'string', description: '可调推理强度 token，需要 provider/model，且必须由该模型声明。' },
      },
    },
    output: textOutput(SUBAGENT_OUTPUT_SCHEMA, renderActivation),
    isConcurrencySafe: () => true,
    async execute(rawArgs: unknown, exec: ToolExecContext): Promise<unknown> {
      if (exec.signal.aborted) throw new BridgeError('ABORTED', '操作已取消，未启动子代理')
      if (exec.agent === undefined || exec.agent === null) throw new BridgeError('PARENT_REQUIRED', SUBAGENT_TOOL + ' 需要父代理上下文')
      const request = parseSubagentArgs(rawArgs)
      const route = await routeFor(request, environment, exec.signal)
      if (exec.signal.aborted) throw new BridgeError('ABORTED', '操作已取消，未启动子代理')
      const backend = environment.backend ?? DEFAULT_SUBAGENT_BACKEND
      backendAvailable(environment.subagents, backend, route !== undefined)
      const text = composeChildPrompt(request.role, request.prompt, environment.runtimeRoot)
      const spec: BridgeRecord = {
        provider: backend, label: request.description, signal: exec.signal, delivery: 'parent', parent: exec.agent,
        prompt: [{ type: 'text', text }],
        ...(request.name === undefined ? {} : { name: request.name }),
        ...(route === undefined ? {} : { agentOptions: { provider: route.provider, model: route.model, ...(route.reasoningEffort === undefined ? {} : { reasoningEffort: route.reasoningEffort }) } }),
      }
      let result: unknown
      try { result = await environment.subagents.startActivation(spec) } catch (cause) {
        if (exec.signal.aborted) throw new BridgeError('ABORTED', '子代理启动期间操作已取消')
        throw new BridgeError('SUBAGENT_START_FAILED', '子代理没有启动：' + (cause instanceof Error ? cause.message : String(cause)))
      }
      // DSH 的 subagents.startActivation 返回回执 { childId, name, result, dispose }；
      // 只有原生 subagent 工具把它包装成 { kind: 'activation', name }。
      if (!isRecord(result)) throw new BridgeError('SUBAGENT_RESULT_INVALID', '子代理服务没有返回有效的启动回执')
      const name = nonEmpty(result.name)
      if (name === undefined) throw new BridgeError('SUBAGENT_RESULT_INVALID', '子代理服务没有返回激活名称')
      return { kind: 'activation', name }
    },
  }
}

export const INTERRUPT_OUTPUT_SCHEMA: BridgeRecord = {
  type: 'object', additionalProperties: false, required: ['accepted'], properties: { accepted: { type: 'boolean' } },
}

export function createInterruptTool(subagents: SubagentsFace): ToolDefinition {
  return {
    name: INTERRUPT_TOOL,
    host: 'independent',
    description: '请求停止一个子代理当前回合。参数 agent 是 list_agents 中的名称或 Session id；这是停止请求，不证明对方已经停止。',
    parameters: {
      type: 'object', additionalProperties: false, required: ['agent'], properties: { agent: { type: 'string', description: '要停止的子代理名或 Session id。' } },
    },
    output: textOutput(INTERRUPT_OUTPUT_SCHEMA, value => isRecord(value) && value.accepted === true ? '已向子代理发送停止请求。' : '停止请求结果格式无效'),
    isConcurrencySafe: () => true,
    async execute(rawArgs: unknown, exec: ToolExecContext): Promise<unknown> {
      if (!isRecord(rawArgs)) throw new BridgeError('INVALID_ARGS', INTERRUPT_TOOL + ' 需要对象参数')
      rejectUnknown(rawArgs, ['agent'], INTERRUPT_TOOL)
      const agent = optionalString(rawArgs, 'agent', INTERRUPT_TOOL)
      if (agent === undefined) throw new BridgeError('INVALID_ARGS', INTERRUPT_TOOL + ' 需要非空 agent')
      if (exec.signal.aborted) throw new BridgeError('ABORTED', '操作已取消')
      if (exec.agent === undefined || exec.agent === null) throw new BridgeError('PARENT_REQUIRED', INTERRUPT_TOOL + ' 需要父代理上下文')
      if (subagents.resolveName === undefined || subagents.interrupt === undefined) throw new BridgeError('INTERRUPT_UNAVAILABLE', '当前子代理服务不支持按名称停止，请使用宿主原生代理控制。')
      let target: unknown
      try { target = await subagents.resolveName(exec.agent, agent, exec.signal) } catch (cause) {
        throw new BridgeError('SUBAGENT_NOT_FOUND', '找不到子代理「' + agent + '」：' + (cause instanceof Error ? cause.message : String(cause)))
      }
      const targetId = nonEmpty(target)
      if (targetId === undefined) throw new BridgeError('SUBAGENT_NOT_FOUND', '找不到子代理「' + agent + '」')
      try { subagents.interrupt(targetId, { kind: 'ancestor', agent: exec.agent }) } catch (cause) {
        throw new BridgeError('INTERRUPT_FAILED', '停止请求没有发出：' + (cause instanceof Error ? cause.message : String(cause)))
      }
      return { accepted: true }
    },
  }
}

export function createModelsTool(llm: LlmFace): ToolDefinition {
  return {
    name: MODELS_TOOL,
    host: 'independent',
    description: [
      '只读列出当前部署实际提供的 provider、模型 id、可调 reasoning_effort 和默认值。',
      '只在需要发现或核对模型路由时调用。不要把 provider、model、effort 拼成一个字符串；不要在未列出的模型上猜测。失败会按 provider/model 保留，不伪造空目录成功。',
    ].join('\n'),
    parameters: {
      type: 'object', additionalProperties: false,
      properties: { provider: { type: 'string', description: '可选：按 provider id 或显示名称过滤；省略列出全部。' } },
    },
    output: textOutput(CATALOGUE_SCHEMA, renderCatalogue),
    isConcurrencySafe: () => true,
    async execute(rawArgs: unknown, exec: ToolExecContext): Promise<unknown> {
      try {
        const args = rawArgs === undefined ? {} : rawArgs
        if (!isRecord(args)) throw new BridgeError('INVALID_ARGS', MODELS_TOOL + ' 需要对象参数')
        rejectUnknown(args, ['provider'], MODELS_TOOL)
        const provider = optionalString(args, 'provider', MODELS_TOOL)
        const catalogue = await collectModelCatalogue(llm, provider, exec.signal)
        return { ok: true, ...catalogue }
      } catch (cause) { return errorResult(cause, 'MODELS_FAILED') }
    },
  }
}

interface RolesRequest {
  readonly action: 'list' | 'set' | 'reset'
  readonly role?: RoleId
  readonly route?: RoleRoute
  readonly all: boolean
}

export function parseRolesArgs(rawArgs: unknown): RolesRequest {
  const args = rawArgs === undefined ? {} : rawArgs
  if (!isRecord(args)) throw new BridgeError('INVALID_ARGS', ROLES_TOOL + ' 需要对象参数')
  rejectUnknown(args, ['action', 'role', 'provider', 'model', 'reasoning_effort', 'all'], ROLES_TOOL)
  const rawAction = args.action ?? 'list'
  if (rawAction !== 'list' && rawAction !== 'set' && rawAction !== 'reset') throw new BridgeError('INVALID_ARGS', 'action 必须是 list、set 或 reset')
  if (rawAction === 'list') {
    for (const key of ['role', 'provider', 'model', 'reasoning_effort', 'all']) if (args[key] !== undefined) throw new BridgeError('INVALID_ARGS', 'list 不接受 ' + key)
    return { action: 'list', all: false }
  }
  const rawRole = args.role
  if (rawRole !== undefined && !isRoleId(rawRole)) throw new BridgeError('INVALID_ARGS', '未知角色；可选 poteto-agent、comment-sicko')
  const role = rawRole === undefined ? undefined : rawRole
  if (rawAction === 'reset') {
    if (role === undefined && args.all !== true) throw new BridgeError('INVALID_ARGS', 'reset 需要 role，或 all:true 清除全部角色配置')
    if (role !== undefined && args.all !== undefined) throw new BridgeError('INVALID_ARGS', 'reset 不能同时指定 role 与 all')
    for (const key of ['provider', 'model', 'reasoning_effort']) if (args[key] !== undefined) throw new BridgeError('INVALID_ARGS', 'reset 不接受 ' + key)
    return { action: 'reset', ...(role === undefined ? {} : { role }), all: role === undefined }
  }
  if (args.all !== undefined) throw new BridgeError('INVALID_ARGS', 'set 不接受 all')
  if (role === undefined) throw new BridgeError('INVALID_ARGS', 'set 需要 role')
  const provider = optionalString(args, 'provider', ROLES_TOOL)
  const model = optionalString(args, 'model', ROLES_TOOL)
  if (provider === undefined || model === undefined) throw new BridgeError('INVALID_ARGS', 'set 需要非空 provider 与 model')
  const effort = optionalString(args, 'reasoning_effort', ROLES_TOOL)
  return { action: 'set', role, route: { provider, model, ...(effort === undefined ? {} : { reasoningEffort: effort }) }, all: false }
}

function rolesSnapshot(dshHome: string, action: string): BridgeRecord {
  const loaded = loadRoleConfiguration(dshHome)
  if (loaded.status === 'unreadable') throw new BridgeError('ROLE_FILE_INVALID', loaded.reason ?? '角色配置不可读：' + loaded.path)
  const roles: BridgeRecord[] = []
  for (const definition of ROLE_DEFINITIONS) {
    const route = loaded.roles[definition.id]
    roles.push({
      id: definition.id, title: definition.title, summary: definition.summary, configured: route !== undefined,
      ...(route === undefined ? {} : { route: { provider: route.provider, model: route.model, ...(route.reasoningEffort === undefined ? {} : { reasoningEffort: route.reasoningEffort }) } }),
    })
  }
  return { ok: true, action, path: loaded.path, roles }
}

export function createRolesTool(llm: LlmFace, dshHome: string): ToolDefinition {
  return {
    name: ROLES_TOOL,
    host: 'independent',
    description: [
      '读取或管理 pstack 角色到 DSH 模型路由的持久配置；默认 action=list。只列角色是否继承父会话或有显式路由，不读任何密钥。',
      'set 会写入全局 DSH_HOME/pstack/roles.json，只能在用户明确要求配置某角色模型、或用户调用的 setup 技能要求更新角色时使用；先用 pstack_models 查实际 provider/model/effort，写入前目录会再次校验。',
      'reset 用 role 清除一个角色，或 all:true 清除全部。配置损坏时拒绝覆盖原文件。pstack_subagent 显式路由优先于这里，未配置则继承父会话。',
    ].join('\n'),
    parameters: {
      type: 'object', additionalProperties: false,
      properties: {
        action: { type: 'string', enum: ['list', 'set', 'reset'], description: '默认 list。' },
        role: { type: 'string', enum: ['poteto-agent', 'comment-sicko'], description: 'set/reset 的目标角色。' },
        provider: { type: 'string', description: 'set 的模型提供方 id，来自 pstack_models。' },
        model: { type: 'string', description: 'set 的模型 id，来自 pstack_models。' },
        reasoning_effort: { type: 'string', description: 'set 的可选推理强度 token，须由该模型声明。' },
        all: { type: 'boolean', description: 'reset 时设为 true 清除全部角色；不能与 role 同用。' },
      },
    },
    output: jsonText(ROLES_OUTPUT_SCHEMA),
    isConcurrencySafe: () => true,
    async execute(rawArgs: unknown, exec: ToolExecContext): Promise<unknown> {
      try {
        const request = parseRolesArgs(rawArgs)
        if (request.action === 'list') return rolesSnapshot(dshHome, 'list')
        if (request.action === 'set') {
          if (request.role === undefined || request.route === undefined) throw new BridgeError('INVALID_ARGS', 'set 参数不完整')
          const route = await resolveAdvertisedRoute(llm, request.route, exec.signal)
          saveRoleRoute(dshHome, request.role, { provider: route.provider, model: route.id, ...(request.route.reasoningEffort === undefined ? {} : { reasoningEffort: request.route.reasoningEffort }) })
          return rolesSnapshot(dshHome, 'set')
        }
        resetRoleRoutes(dshHome, request.all ? undefined : request.role)
        return rolesSnapshot(dshHome, 'reset')
      } catch (cause) { return errorResult(cause, 'ROLES_FAILED') }
    },
  }
}

export interface BridgeContextFace {
  readonly tools?: unknown
  readonly subagents?: unknown
  readonly llm?: unknown
  readonly logger?: LoggerLike
}

export interface BridgeInstallOptions {
  readonly runtimeRoot: string
  readonly dshHome?: string
  readonly backend?: string
  readonly logger?: LoggerLike
}

function disposeRegistration(disposer: unknown): void {
  if (typeof disposer === 'function') {
    try { disposer() } catch { /* 宿主已经回收该注册 */ }
    return
  }
  if (isRecord(disposer) && typeof disposer.dispose === 'function') {
    try { disposer.dispose() } catch { /* 宿主已经回收该注册 */ }
  }
}

/** 按实际可用服务注册原生桥工具；任一工具注册失败只影响自身。 */
export function installNativeBridge(ctx: BridgeContextFace, options: BridgeInstallOptions): () => void {
  const logger = options.logger ?? ctx.logger
  const tools = readToolsRegistry(ctx.tools)
  if (tools === undefined) { logger?.warn?.('[pstack] 原生工具桥未注册：工具服务不可用。'); return () => {} }
  const llm = readLlmFace(ctx.llm)
  const subagents = readSubagentsFace(ctx.subagents)
  const dshHome = options.dshHome ?? resolveDshHome()
  const definitions: ToolDefinition[] = []
  if (llm !== undefined) {
    definitions.push(createModelsTool(llm), createRolesTool(llm, dshHome))
  } else logger?.warn?.('[pstack] pstack_models 与 pstack_roles 未注册：模型服务不可用。')
  if (subagents === undefined) logger?.warn?.('[pstack] pstack_subagent 与 pstack_interrupt 未注册：子代理服务不可用。')
  else {
    definitions.push(createInterruptTool(subagents))
    if (llm === undefined) logger?.warn?.('[pstack] pstack_subagent 未注册：无法验证模型路由的模型服务不可用。')
    else definitions.push(createSubagentTool({ subagents, llm, runtimeRoot: options.runtimeRoot, dshHome, ...(options.backend === undefined ? {} : { backend: options.backend }) }))
  }
  const disposers: unknown[] = []
  const registeredNames: string[] = []
  for (const definition of definitions) {
    try {
      disposers.push(tools.register(definition))
      registeredNames.push(definition.name)
    } catch (cause) {
      logger?.warn?.('[pstack] 原生工具 ' + definition.name + ' 未注册：' + (cause instanceof Error ? cause.message : String(cause)))
    }
  }
  if (registeredNames.length > 0) logger?.info?.('[pstack] 原生工具桥已注册：' + registeredNames.join('、'))
  let released = false
  return () => {
    if (released) return
    released = true
    for (const disposer of disposers.reverse()) disposeRegistration(disposer)
  }
}
