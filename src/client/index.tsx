/**
 * DSH 网页端入口：只注册输入栏左下角的一个技能按钮槽位。
 * 没有硬服务依赖；slots 缺席时安静降级，绝不让插件 apply 抛出而拖垮网页启动。
 */
import { ensureStyles } from './styles.ts'
import { PstackSkillsControl } from './PstackSkillsButton.tsx'

export const name = 'pstack-client'
export const inject: string[] = []

interface SlotsFace {
  inject(name: string, callback: () => unknown): unknown
  register(spec: { name: string; id: string; order?: number }, component: unknown): () => void
}
interface ClientContextFace {
  inject?(services: string[], callback: (ctx: ClientContextFace) => unknown): unknown
  slots?: SlotsFace
}

function warn(message: string, cause: unknown): void {
  try { console.warn('[pstack] ' + message, cause) } catch { /* 控制台不可用时保持静默降级 */ }
}

function mount(slots: SlotsFace | undefined): void {
  if (!slots || typeof slots.inject !== 'function') return
  try {
    slots.inject('conversation.input.left', () => {
      try {
        return slots.register({ name: 'conversation.input.left', id: 'pstack-skills', order: 60 }, PstackSkillsControl)
      } catch (cause) {
        warn('输入栏技能按钮未挂载。', cause)
        return () => {}
      }
    })
  } catch (cause) {
    warn('输入栏技能按钮未挂载。', cause)
  }
}

export function apply(ctx: ClientContextFace): void {
  try {
    ensureStyles()
    if (typeof ctx.inject === 'function') {
      ctx.inject(['slots'], slotsCtx => { mount(slotsCtx.slots) })
    } else {
      mount(ctx.slots)
    }
  } catch (cause) {
    warn('输入栏技能按钮初始化失败。', cause)
  }
}

export default { name, inject, apply }
