export interface AnchorRect { readonly left: number; readonly top: number; readonly bottom: number; readonly right: number }
export interface ViewportSize { readonly width: number; readonly height: number }
export interface PlacementOptions { readonly preferredWidth?: number; readonly maxHeight?: number; readonly gap?: number; readonly margin?: number; readonly minAboveHeight?: number }
export interface MenuPlacement {
  readonly side: 'above' | 'below'
  readonly left: number
  readonly width: number
  readonly maxHeight: number
  /** 使用 fixed 定位时，与 side 对应的偏移；另一项为 undefined。 */
  readonly top?: number
  readonly bottom?: number
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

/**
 * 选择浮层放在按钮上方还是下方，并约束到视口内。
 * 优先上方，只有上方明显不够且下方更宽裕时才翻转；水平方向永远不越界。
 */
export function computeMenuPlacement(
  anchor: AnchorRect,
  viewport: ViewportSize,
  options: PlacementOptions = {},
): MenuPlacement {
  const preferredWidth = options.preferredWidth ?? 392
  const maxHeight = options.maxHeight ?? 520
  const gap = options.gap ?? 8
  const margin = options.margin ?? 8
  const minAboveHeight = options.minAboveHeight ?? 220
  const viewportWidth = Math.max(0, viewport.width)
  const viewportHeight = Math.max(0, viewport.height)
  const width = Math.max(0, Math.min(preferredWidth, viewportWidth - margin * 2))
  const aboveSpace = Math.max(0, anchor.top - gap - margin)
  const belowSpace = Math.max(0, viewportHeight - anchor.bottom - gap - margin)
  const placeAbove = aboveSpace >= minAboveHeight || aboveSpace >= belowSpace
  const usedHeight = Math.min(maxHeight, placeAbove ? aboveSpace : belowSpace)
  const maxLeft = Math.max(margin, viewportWidth - width - margin)
  const left = clamp(anchor.left, margin, maxLeft)
  return placeAbove
    ? { side: 'above', left, width, maxHeight: usedHeight, bottom: viewportHeight - anchor.top + gap }
    : { side: 'below', left, width, maxHeight: usedHeight, top: anchor.bottom + gap }
}
