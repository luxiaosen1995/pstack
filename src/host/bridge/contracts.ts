/** 原生桥使用的结构化契约；不依赖宿主包类型，运行时逐项检查能力。 */

export type BridgeRecord = Record<string, unknown>

export interface ToolExecContext {
  readonly signal: AbortSignal
  readonly agent?: unknown
}

export interface ToolOutput {
  readonly schema: BridgeRecord
  render(args: unknown, value: unknown): readonly { readonly type: 'text'; readonly text: string }[]
}

export interface ToolDefinition {
  readonly name: string
  readonly host: 'independent'
  readonly description: string
  readonly parameters: BridgeRecord
  readonly output: ToolOutput
  isConcurrencySafe(): boolean
  execute(rawArgs: unknown, exec: ToolExecContext): Promise<unknown>
}

export interface ToolsRegistry {
  register(definition: ToolDefinition): unknown
}

export interface LoggerLike {
  warn?(message: string): void
  info?(message: string): void
}

export interface ErrorBody {
  readonly code: string
  readonly message: string
}

export class BridgeError extends Error {
  readonly code: string
  constructor(code: string, message: string) {
    super(message)
    this.name = 'BridgeError'
    this.code = code
  }
}

export function isRecord(value: unknown): value is BridgeRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function nonEmpty(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined
}

export function errorBody(cause: unknown, code = 'PSTACK_BRIDGE_ERROR'): ErrorBody {
  if (cause instanceof BridgeError) return { code: cause.code, message: cause.message }
  if (cause instanceof Error && cause.message.trim() !== '') return { code, message: cause.message }
  return { code, message: typeof cause === 'string' && cause.trim() !== '' ? cause : '未知错误' }
}

export function errorResult(cause: unknown, code?: string): { readonly ok: false; readonly error: ErrorBody } {
  return { ok: false, error: errorBody(cause, code) }
}

export const ERROR_SCHEMA: BridgeRecord = {
  type: 'object',
  properties: { code: { type: 'string' }, message: { type: 'string' } },
  required: ['code', 'message'],
  additionalProperties: false,
}

export function textOutput(schema: BridgeRecord, render: (value: unknown) => string): ToolOutput {
  return {
    schema,
    render: (_args, value) => [{ type: 'text', text: render(value) }],
  }
}

export function jsonText(schema: BridgeRecord): ToolOutput {
  return textOutput(schema, value => JSON.stringify(value, null, 2))
}
