import { describe, expect, it } from 'vitest'
import { computeMenuPlacement, computePreviewPlacement } from '../src/shared/placement.ts'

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

describe('正文预览外侧定位', () => {
  const wide = { width: 1920, height: 1080 }
  const menu = { left: 300, top: 300, right: 692, bottom: 820 }
  const row = { left: 310, top: 500, right: 680, bottom: 552 }

  it('1920 宽屏优先放在菜单右侧，宽度 400、与菜单间隔 10，纵向贴着当前行', () => {
    const result = computePreviewPlacement(row, menu, wide)
    expect(result).toEqual({ side: 'right', left: 702, top: 500, width: 400, minHeight: 220, maxHeight: 420 })
    expect(result.left).toBeGreaterThanOrEqual(menu.right + 10)
    expect(result.top).toBeLessThanOrEqual(row.top)
    expect(result.top + result.minHeight).toBeGreaterThanOrEqual(row.bottom)
  })

  it('底部行仍覆盖指针高度并收在视口内，最多缩小可读区而不是越界', () => {
    const bottomRow = { ...row, top: 900, bottom: 952 }
    const result = computePreviewPlacement(bottomRow, menu, wide)
    expect(result.side).toBe('right')
    expect(result.top).toBe(852)
    expect(result.minHeight).toBe(220)
    expect(result.maxHeight).toBe(220)
    expect(result.top).toBeLessThanOrEqual(bottomRow.top)
    expect(result.top + result.minHeight).toBeGreaterThanOrEqual(bottomRow.bottom)
    expect(result.top + result.maxHeight).toBeLessThanOrEqual(wide.height - 8)
  })

  it('右侧不足时回退菜单左侧，仍完全位于菜单外且不越出左边界', () => {
    const rightDocked = { ...menu, left: 980, right: 1372 }
    const result = computePreviewPlacement(row, rightDocked, viewport)
    expect(result.side).toBe('left')
    expect(result.width).toBe(400)
    expect(result.left).toBe(570)
    expect(result.left + result.width).toBe(rightDocked.left - 10)
    expect(result.left).toBeGreaterThanOrEqual(8)
  })

  it('390 窄窗两侧都不足时就地浮层：宽度扣边距、位于当前行下方且可滚动高度充足', () => {
    const narrowMenu = { left: 8, top: 20, right: 382, bottom: 520 }
    const narrowRow = { left: 18, top: 180, right: 348, bottom: 232 }
    const result = computePreviewPlacement(narrowRow, narrowMenu, { width: 390, height: 844 })
    expect(result).toEqual({ side: 'overlay', left: 8, top: 242, width: 374, minHeight: 220, maxHeight: 420 })
  })

  it('窄窗下方不足时改为紧贴当前行上方，底边与上边都不越界', () => {
    const narrowMenu = { left: 8, top: 20, right: 382, bottom: 500 }
    const lowerRow = { left: 18, top: 420, right: 348, bottom: 470 }
    const result = computePreviewPlacement(lowerRow, narrowMenu, { width: 390, height: 500 })
    expect(result.side).toBe('overlay')
    expect(result.left).toBe(8)
    expect(result.width).toBe(374)
    expect(result.top).toBe(8)
    expect(result.maxHeight).toBe(402)
    expect(result.top + result.maxHeight).toBe(lowerRow.top - 10)
  })

  it('极窄窗口可用宽度低于首选值，但不产生负高度或横向越界', () => {
    const tinyMenu = { left: 8, top: 20, right: 322, bottom: 240 }
    const tinyRow = { left: 18, top: 110, right: 300, bottom: 160 }
    const result = computePreviewPlacement(tinyRow, tinyMenu, { width: 320, height: 260 })
    expect(result.side).toBe('overlay')
    expect(result.left).toBe(8)
    expect(result.width).toBe(304)
    expect(result.maxHeight).toBeGreaterThan(0)
    expect(result.minHeight).toBeLessThanOrEqual(result.maxHeight)
    expect(result.left + result.width).toBeLessThanOrEqual(320 - 8)
    expect(result.top + result.maxHeight).toBeLessThanOrEqual(260 - 8)
  })
})
