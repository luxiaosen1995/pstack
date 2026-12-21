/**
 * DSH 宿主入口：把一个只供用户显式调用的 pstack SkillProvider 挂到 ctx.skills。
 * 这里不注册模型可见工具，也不在任何入口预读 SKILL.md 正文。
 * skills 服务通过可选 ctx.inject 接入，缺失时只记录中文警告，不让宿主 pending 或启动失败。
 */
import { fileURLToPath } from 'node:url'
import { createPstackProvider, PROVIDER_NAME, type LoggerLike } from './host/provider.ts'

export const name = 'pstack'
export const inject: string[] = []

interface SkillsFace {
  registerProvider(factory: (control: unknown) => unknown): () => void | Promise<void>
}
interface ContextFace {
  skills?: SkillsFace
  logger?: LoggerLike
  effect?(callback: () => unknown, label?: string): unknown
  inject?(services: string[], callback: (ctx: ContextFace) => unknown): unknown
}

function warn(ctx: ContextFace, message: string): void {
  try { ctx.logger?.warn?.(message) } catch { /* 只记录，不阻断宿主 */ }
}

function install(ctx: ContextFace): void {
  const skills = ctx.skills
  if (!skills || typeof skills.registerProvider !== 'function') {
    warn(ctx, '[pstack] 技能服务不可用，pstack 技能入口未注册。')
    return
  }
  let provider: ReturnType<typeof createPstackProvider> | undefined
  const register = () => {
    try {
      const runtimeRoot = fileURLToPath(new URL('../runtime/', import.meta.url))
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
    ctx.logger?.info?.(`[pstack] 已注册 ${PROVIDER_NAME}：技能只在用户显式调用时按需加载`)
  } catch (cause) {
    warn(ctx, `[pstack] 技能提供方未注册：${cause instanceof Error ? cause.message : String(cause)}`)
  }
}

export function apply(ctx: ContextFace): void {
  try {
    if (typeof ctx.inject === 'function') {
      ctx.inject(['skills'], serviceCtx => { install(serviceCtx) })
    } else {
      install(ctx)
    }
  } catch (cause) {
    warn(ctx, `[pstack] 技能提供方初始化失败：${cause instanceof Error ? cause.message : String(cause)}`)
  }
}

export default { name, inject, apply }
