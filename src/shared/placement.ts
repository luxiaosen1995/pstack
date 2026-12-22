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

export interface PreviewPlacementOptions {
  readonly preferredWidth?: number
  readonly maxHeight?: number
  readonly minOutsideWidth?: number
  readonly minReadableHeight?: number
  readonly gap?: number
  readonly margin?: number
}

export interface PreviewPlacement {
  readonly side: 'right' | 'left' | 'overlay'
  readonly left: number
  readonly top: number
  readonly width: number
  readonly minHeight: number
  readonly maxHeight: number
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

/**
 * 把正文预览放在菜单外侧、贴近当前技能行；只有两侧都容不下可读宽度时，才退回贴行的就地浮层。
 * 结果全部使用视口坐标，调用方以 fixed 定位。
 */
export function computePreviewPlacement(
  anchor: AnchorRect,
  menu: AnchorRect,
  viewport: ViewportSize,
  options: PreviewPlacementOptions = {},
): PreviewPlacement {
  const preferredWidth = options.preferredWidth ?? 400
  const maxHeight = options.maxHeight ?? 420
  const minOutsideWidth = options.minOutsideWidth ?? 280
  const minReadableHeight = options.minReadableHeight ?? 220
  const gap = options.gap ?? 10
  const margin = options.margin ?? 8
  const viewportWidth = Math.max(0, viewport.width)
  const viewportHeight = Math.max(0, viewport.height)
  const usableHeight = Math.max(0, viewportHeight - margin * 2)
  const heightCap = Math.min(maxHeight, usableHeight)
  const readable = Math.min(minReadableHeight, heightCap)
  const rightStart = menu.right + gap
  const rightAvailable = Math.max(0, viewportWidth - margin - rightStart)
  const leftEdge = menu.left - gap
  const leftAvailable = Math.max(0, leftEdge - margin)

  if (rightAvailable >= minOutsideWidth || leftAvailable >= minOutsideWidth) {
    const onRight = rightAvailable >= minOutsideWidth
    const available = onRight ? rightAvailable : leftAvailable
    const width = Math.max(0, Math.min(preferredWidth, available))
    const left = onRight ? rightStart : leftEdge - width
    // 向上让出最小可读高度，但底边不越过视口；这样卡片一定覆盖当前行的指针高度。
    const spaceBelow = Math.max(0, viewportHeight - margin - anchor.top)
    const shift = Math.max(0, readable - spaceBelow)
    const maxTop = Math.max(margin, viewportHeight - margin - readable)
    const top = clamp(anchor.top - shift, margin, maxTop)
    return {
      side: onRight ? 'right' : 'left',
      left,
      top,
      width,
      minHeight: readable,
      maxHeight: Math.min(maxHeight, Math.max(0, viewportHeight - margin - top)),
    }
  }

  const width = Math.max(0, Math.min(preferredWidth, viewportWidth - margin * 2))
  const left = clamp(menu.left, margin, Math.max(margin, viewportWidth - margin - width))
  const belowTop = anchor.bottom + gap
  const belowAvailable = Math.max(0, viewportHeight - margin - belowTop)
  const aboveBottom = anchor.top - gap
  const aboveAvailable = Math.max(0, aboveBottom - margin)
  if (belowAvailable >= readable || (belowAvailable >= aboveAvailable && belowAvailable > 0)) {
    const available = Math.min(maxHeight, belowAvailable)
    return { side: 'overlay', left, top: belowTop, width, minHeight: Math.min(readable, available), maxHeight: available }
  }
  if (aboveAvailable > 0) {
    const available = Math.min(maxHeight, aboveAvailable)
    return { side: 'overlay', left, top: aboveBottom - available, width, minHeight: Math.min(readable, available), maxHeight: available }
  }
  // 极端小视口：整张卡片纳入可读区域，避免行占满高度时没有任何可展示位置。
  return { side: 'overlay', left, top: margin, width, minHeight: readable, maxHeight: heightCap }
}
