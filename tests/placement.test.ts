import { describe, expect, it } from 'vitest'
import { computeMenuPlacement } from '../src/shared/placement.ts'

const viewport = { width: 1440, height: 900 }
describe('浮层定位', () => {
  it('空间足够时优先向上展开并限制最大高度', () => {
    const result = computeMenuPlacement({ left: 140, top: 820, bottom: 852, right: 220 }, viewport)
    expect(result.side).toBe('above')
    expect(result.bottom).toBe(88)
    expect(result.left).toBe(140)
    expect(result.maxHeight).toBe(520)
    expect(result.width).toBe(392)
    expect(result.top).toBeUndefined()
  })

  it('上方明显不够且下方更宽裕时翻转，向下也不越界', () => {
    const result = computeMenuPlacement({ left: 450, top: 170, bottom: 204, right: 530 }, viewport)
    expect(result.side).toBe('below')
    expect(result.top).toBe(212)
    expect(result.maxHeight).toBe(520)
  })

  it('窄视口按可用宽度缩放，左右均留出边距', () => {
    const leftEdge = computeMenuPlacement({ left: 2, top: 700, bottom: 730, right: 80 }, { width: 360, height: 800 })
    expect(leftEdge.width).toBe(344)
    expect(leftEdge.left).toBe(8)
    const rightEdge = computeMenuPlacement({ left: 340, top: 700, bottom: 730, right: 355 }, { width: 360, height: 800 })
    expect(rightEdge.left).toBe(8)
    const narrow = computeMenuPlacement({ left: 4, top: 700, bottom: 730, right: 84 }, { width: 320, height: 700 })
    expect(narrow.width).toBe(304)
    expect(narrow.left).toBe(8)
  })

  it('上下都狭窄时选择更大的一侧，不产生负高度', () => {
    const result = computeMenuPlacement({ left: 20, top: 90, bottom: 120, right: 100 }, { width: 400, height: 220 })
    expect(result.side).toBe('below')
    expect(result.maxHeight).toBeGreaterThanOrEqual(0)
  })
})

