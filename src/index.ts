import { fileURLToPath } from 'node:url'
import { installNativeBridge } from './host/bridge/index.ts'
import { createPstackProvider, PROVIDER_NAME, type LoggerLike } from './host/provider.ts'

export const name = 'pstack'
export const inject: string[] = []

interface SkillsFace {
  registerProvider(factory: (control: unknown) => unknown): () => void | Promise<void>
}
interface ContextFace {
  skills?: SkillsFace
  tools?: unknown
  subagents?: unknown
  llm?: unknown
  logger?: LoggerLike
  effect?(callback: () => unknown, label?: string): unknown
  inject?(services: string[], callback: (ctx: ContextFace) => unknown): unknown
}

function warn(ctx: ContextFace, message: string): void {
  try { ctx.logger?.warn?.(message) } catch { /* 只记录，不阻断宿主 */ }
}

function installSkills(ctx: ContextFace, runtimeRoot: string): void {
  const skills = ctx.skills
  if (!skills || typeof skills.registerProvider !== 'function') {
    warn(ctx, '[pstack] 技能服务不可用，pstack 技能入口未注册。')
    return
  }
  let provider: ReturnType<typeof createPstackProvider> | undefined
  const register = () => {
    try {
      provider = createPstackProvider({ runtimeRoot, logger: ctx.logger })
      const unregister = skills.registerProvider((control) => {
        provider?.attachControl(control)
        return provider
      })
      return () => {
        provider?.dispose()
        try { void unregister?.() } catch { /* 释放已释放的注册不阻断卸载 */ }
      }
    } catch (cause) {
      provider?.dispose()
      throw cause
    }
  }
  try {
    if (typeof ctx.effect === 'function') ctx.effect(register, 'pstack.skill-provider')
    else register()
    ctx.logger?.info?.('[pstack] 已注册 ' + PROVIDER_NAME + '：技能只在用户显式调用时按需加载')
  } catch (cause) {
    warn(ctx, '[pstack] 技能提供方未注册：' + (cause instanceof Error ? cause.message : String(cause)))
  }
}

function installBridge(ctx: ContextFace, runtimeRoot: string): void {
  try {
    const register = () => installNativeBridge(ctx, { runtimeRoot, ...(ctx.logger === undefined ? {} : { logger: ctx.logger }) })
    if (typeof ctx.effect === 'function') ctx.effect(register, 'pstack.native-bridge')
    else register()
  } catch (cause) {
    warn(ctx, '[pstack] 原生工具桥初始化失败：' + (cause instanceof Error ? cause.message : String(cause)))
  }
}

export function apply(ctx: ContextFace): void {
  try {
    const runtimeRoot = fileURLToPath(new URL('../runtime/', import.meta.url))
    if (typeof ctx.inject === 'function') {
      ctx.inject(['skills'], serviceCtx => { installSkills(serviceCtx, runtimeRoot) })
      ctx.inject(['tools', 'subagents', 'llm'], serviceCtx => { installBridge(serviceCtx, runtimeRoot) })
    } else {
      installSkills(ctx, runtimeRoot)
      installBridge(ctx, runtimeRoot)
    }
  } catch (cause) {
    warn(ctx, '[pstack] 插件初始化失败：' + (cause instanceof Error ? cause.message : String(cause)))
  }
}

export default { name, inject, apply }
