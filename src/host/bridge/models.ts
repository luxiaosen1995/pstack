import { BridgeError, isRecord, nonEmpty, type BridgeRecord } from './contracts.ts'

export interface ModelRoute {
  readonly provider: string
  readonly id: string
  readonly efforts: readonly string[]
  readonly defaultEffort?: string
  readonly error?: string
}

export interface ProviderRoutes {
  readonly provider: string
  readonly name: string
  readonly models: readonly ModelRoute[]
  readonly error?: string
}

export interface ModelCatalogue {
  readonly providers: readonly ProviderRoutes[]
  readonly providerFilter?: string
}

/** 只读取实际 llm 服务暴露的方法；目录发现失败保留为数据，不伪造模型。 */
export interface LlmFace {
  listProviders(): unknown
  listModels(provider: string): unknown
  resolveModelInfo(provider: string, model: string, signal: AbortSignal): unknown
  resolveCallConfig?(route: { readonly provider: string; readonly model: string; readonly reasoningEffort?: string }, signal: AbortSignal): unknown
}

function messageOf(cause: unknown): string {
  if (cause instanceof Error && cause.message.trim() !== '') return cause.message
  if (typeof cause === 'string' && cause.trim() !== '') return cause.trim()
  return '未知错误'
}

function parseModel(id: string, value: unknown): { readonly id: string; readonly efforts: readonly string[]; readonly defaultEffort?: string } {
  if (!isRecord(value)) return { id, efforts: [] }
  const reasoning = value.reasoning
  if (!isRecord(reasoning)) return { id, efforts: [] }
  const efforts: string[] = []
  if (Array.isArray(reasoning.efforts)) {
    for (const effort of reasoning.efforts) {
      const token = isRecord(effort) ? nonEmpty(effort.id) : nonEmpty(effort)
      if (token !== undefined && !efforts.includes(token)) efforts.push(token)
    }
  }
  const defaultEffort = nonEmpty(reasoning.defaultEffort)
  return { id, efforts, ...(defaultEffort === undefined ? {} : { defaultEffort }) }
}

function abort(signal: AbortSignal): void {
  if (signal.aborted) throw new BridgeError('ABORTED', '操作已取消')
}

/** 发现当前部署的 provider、模型和推理强度；单个失败不会隐藏其余目录。 */
export async function collectModelCatalogue(llm: LlmFace, filter: string | undefined, signal: AbortSignal): Promise<ModelCatalogue> {
  abort(signal)
  let listed: unknown
  try { listed = llm.listProviders() } catch (cause) {
    throw new BridgeError('MODELS_UNAVAILABLE', '无法读取当前模型目录：' + messageOf(cause))
  }
  if (!Array.isArray(listed)) throw new BridgeError('MODELS_INVALID', '当前模型目录格式无效：provider 列表不是数组')
  const wanted = filter?.trim()
  const providers: ProviderRoutes[] = []
  for (const item of listed) {
    abort(signal)
    if (!isRecord(item)) continue
    const provider = nonEmpty(item.id)
    if (provider === undefined) continue
    const name = nonEmpty(item.name) ?? provider
    if (wanted !== undefined && wanted !== provider && wanted !== name) continue
    let modelValues: unknown
    try { modelValues = await llm.listModels(provider) } catch (cause) {
      if (signal.aborted) abort(signal)
      providers.push({ provider, name, models: [], error: messageOf(cause) })
      continue
    }
    if (!Array.isArray(modelValues)) {
      providers.push({ provider, name, models: [], error: '模型发现没有返回数组' })
      continue
    }
    const models: ModelRoute[] = []
    for (const rawModel of modelValues) {
      abort(signal)
      const modelRecord: BridgeRecord | undefined = isRecord(rawModel) ? rawModel : undefined
      const id = modelRecord === undefined ? nonEmpty(rawModel) : nonEmpty(modelRecord.id)
      if (id === undefined) continue
      try {
        const resolved = await llm.resolveModelInfo(provider, id, signal)
        if (signal.aborted) abort(signal)
        const parsed = parseModel(id, resolved)
        models.push({ provider, id, efforts: parsed.efforts, ...(parsed.defaultEffort === undefined ? {} : { defaultEffort: parsed.defaultEffort }) })
      } catch (cause) {
        if (signal.aborted) abort(signal)
        models.push({ provider, id, efforts: [], error: messageOf(cause) })
      }
    }
    providers.push({ provider, name, models })
  }
  return { providers, ...(wanted === undefined ? {} : { providerFilter: wanted }) }
}

/** 校验并返回一个实际提供的模型路由。 */
export async function resolveAdvertisedRoute(
  llm: LlmFace,
  requested: { readonly provider: string; readonly model: string; readonly reasoningEffort?: string },
  signal: AbortSignal,
): Promise<ModelRoute> {
  const catalogue = await collectModelCatalogue(llm, requested.provider, signal)
  const item = catalogue.providers.find(provider => provider.provider === requested.provider)
  if (item === undefined) throw new BridgeError('MODEL_PROVIDER_NOT_FOUND', '当前部署没有模型提供方「' + requested.provider + '」。请先用 pstack_models 查看实际可用路由。')
  if (item.error !== undefined) throw new BridgeError('MODELS_UNAVAILABLE', '无法验证模型提供方「' + requested.provider + '」：' + item.error)
  const model = item.models.find(entry => entry.id === requested.model)
  if (model === undefined) throw new BridgeError('MODEL_NOT_FOUND', '提供方「' + requested.provider + '」没有模型「' + requested.model + '」。请用 pstack_models 查看实际可用路由。')
  if (model.error !== undefined) throw new BridgeError('MODEL_UNAVAILABLE', '无法解析模型「' + requested.provider + '/' + requested.model + '」：' + model.error)
  if (requested.reasoningEffort !== undefined && !model.efforts.includes(requested.reasoningEffort)) {
    const choices = model.efforts.length === 0 ? '该模型没有声明可调推理强度' : '可用值：' + model.efforts.join('、')
    throw new BridgeError('EFFORT_NOT_ADVERTISED', '模型「' + requested.provider + '/' + requested.model + '」不支持推理强度「' + requested.reasoningEffort + '」。' + choices + '。')
  }
  if (llm.resolveCallConfig !== undefined) {
    try {
      await llm.resolveCallConfig({ provider: requested.provider, model: requested.model, ...(requested.reasoningEffort === undefined ? {} : { reasoningEffort: requested.reasoningEffort }) }, signal)
    } catch (cause) {
      if (signal.aborted) abort(signal)
      throw new BridgeError('ROUTE_UNAVAILABLE', '模型路由当前不可用：' + messageOf(cause))
    }
  }
  return { provider: requested.provider, id: requested.model, efforts: model.efforts, ...(model.defaultEffort === undefined ? {} : { defaultEffort: model.defaultEffort }) }
}

export const CATALOGUE_SCHEMA: BridgeRecord = {
  type: 'object',
  additionalProperties: false,
  properties: {
    ok: { type: 'boolean' },
    providers: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        properties: {
          provider: { type: 'string' }, name: { type: 'string' }, error: { type: 'string' },
          models: {
            type: 'array',
            items: {
              type: 'object', additionalProperties: false,
              properties: {
                provider: { type: 'string' }, id: { type: 'string' }, efforts: { type: 'array', items: { type: 'string' } },
                defaultEffort: { type: 'string' }, error: { type: 'string' },
              },
              required: ['provider', 'id', 'efforts'],
            },
          },
        },
        required: ['provider', 'name', 'models'],
      },
    },
    providerFilter: { type: 'string' },
    error: { type: 'object', properties: { code: { type: 'string' }, message: { type: 'string' } }, required: ['code', 'message'] },
  },
  required: ['ok'],
}

/** 把目录渲染为紧凑可读的中文文本；真实 token 保持原样。 */
export function renderCatalogue(value: unknown): string {
  if (!isRecord(value)) return '模型目录结果格式无效'
  if (value.ok === false) {
    const error = value.error
    return isRecord(error) && typeof error.message === 'string' ? '模型目录读取失败：' + error.message : '模型目录读取失败'
  }
  if (!Array.isArray(value.providers)) return '模型目录结果格式无效'
  if (value.providers.length === 0) return typeof value.providerFilter === 'string' ? '没有匹配「' + value.providerFilter + '」的模型提供方。' : '当前部署没有注册模型提供方。'
  const lines: string[] = []
  for (const raw of value.providers) {
    if (!isRecord(raw) || typeof raw.provider !== 'string' || typeof raw.name !== 'string') continue
    lines.push(raw.provider + '（' + raw.name + '）')
    if (typeof raw.error === 'string') { lines.push('  模型发现失败：' + raw.error); continue }
    if (!Array.isArray(raw.models) || raw.models.length === 0) { lines.push('  没有可用模型'); continue }
    for (const model of raw.models) {
      if (!isRecord(model) || typeof model.id !== 'string') continue
      const efforts = Array.isArray(model.efforts) ? model.efforts.filter((x): x is string => typeof x === 'string') : []
      const details = [efforts.length === 0 ? '没有可调推理强度' : '推理强度：' + efforts.join('、')]
      if (typeof model.defaultEffort === 'string') details.push('默认：' + model.defaultEffort)
      if (typeof model.error === 'string') details.push('解析失败：' + model.error)
      lines.push('  ' + model.id + ' — ' + details.join('；'))
    }
  }
  return lines.join('\n')
}
