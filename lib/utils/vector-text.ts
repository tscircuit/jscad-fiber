import {
  HERSHEY_SIMPLEX_GLYPHS,
  HERSHEY_SIMPLEX_HEIGHT,
} from "./hershey-simplex-font"

export type Point2 = [number, number]
export type TextAlign = "left" | "center" | "right"

interface DecodedGlyph {
  width: number
  polylines: Point2[][]
}

const FALLBACK_GLYPH_CODE = 63

function decodeGlyph(charCode: number): DecodedGlyph {
  const encoded =
    HERSHEY_SIMPLEX_GLYPHS[charCode] ??
    HERSHEY_SIMPLEX_GLYPHS[FALLBACK_GLYPH_CODE]
  const [widthStr, strokesStr = ""] = encoded.split("|")
  const width = Number(widthStr)
  if (!strokesStr) return { width, polylines: [] }

  const polylines: Point2[][] = []
  for (const stroke of strokesStr.split(";")) {
    const nums = stroke.split(",").map(Number)
    const pts: Point2[] = []
    for (let i = 0; i + 1 < nums.length; i += 2) {
      pts.push([nums[i]!, nums[i + 1]!])
    }
    if (pts.length > 0) polylines.push(pts)
  }
  return { width, polylines }
}

/** Build scaled and aligned 2D stroke polylines from ASCII text. */
export function buildVectorTextPolylines(opts: {
  text: string
  size?: number
  letterSpacing?: number
  lineSpacing?: number
  align?: TextAlign
}): Point2[][] {
  const size = opts.size ?? 10
  const letterSpacing = opts.letterSpacing ?? 0
  const lineSpacing = opts.lineSpacing ?? 1.4
  const align = opts.align ?? "left"

  const scale = size / HERSHEY_SIMPLEX_HEIGHT
  const lines = opts.text.replace(/\r\n/g, "\n").split("\n")
  const allPolylines: Point2[][] = []

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const line = lines[lineIdx]!
    const lineYOffset = -lineIdx * size * lineSpacing
    let cursorX = 0
    const linePolylines: Point2[][] = []

    for (let charIdx = 0; charIdx < line.length; charIdx++) {
      const code = line.charCodeAt(charIdx)
      const glyph = decodeGlyph(code)
      for (const stroke of glyph.polylines) {
        linePolylines.push(
          stroke.map(([gx, gy]) => [
            cursorX + gx * scale,
            lineYOffset + gy * scale,
          ]),
        )
      }
      cursorX += glyph.width * scale
      if (charIdx < line.length - 1) cursorX += letterSpacing
    }

    const alignOffsetX =
      align === "center" ? -cursorX / 2 : align === "right" ? -cursorX : 0

    for (const polyline of linePolylines) {
      allPolylines.push(
        alignOffsetX === 0
          ? polyline
          : polyline.map(([px, py]) => [px + alignOffsetX, py]),
      )
    }
  }

  return allPolylines
}

function createCirclePolygon(
  center: Point2,
  radius: number,
  steps: number,
): Point2[] {
  const pts: Point2[] = []
  for (let i = 0; i < steps; i++) {
    const angle = (2 * Math.PI * i) / steps
    pts.push([
      center[0] + radius * Math.cos(angle),
      center[1] + radius * Math.sin(angle),
    ])
  }
  return pts
}

function createCapsulePolygon(
  start: Point2,
  end: Point2,
  radius: number,
  segments: number,
): Point2[] {
  const baseAngle = Math.atan2(end[1] - start[1], end[0] - start[0])
  const pts: Point2[] = []

  // Trace CCW around end cap, then back along start cap so the hull is strictly CCW convex.
  for (let i = 0; i <= segments; i++) {
    const angle = baseAngle - Math.PI / 2 + (Math.PI * i) / segments
    pts.push([
      end[0] + radius * Math.cos(angle),
      end[1] + radius * Math.sin(angle),
    ])
  }
  for (let i = 0; i <= segments; i++) {
    const angle = baseAngle + Math.PI / 2 + (Math.PI * i) / segments
    pts.push([
      start[0] + radius * Math.cos(angle),
      start[1] + radius * Math.sin(angle),
    ])
  }
  return pts
}

/** Expand a stroke polyline into CCW convex 2D capsule polygons. */
export function polylineToCapsulePolygons(
  polyline: Point2[],
  radius: number,
  segments = 8,
): Point2[][] {
  if (!Number.isFinite(radius) || radius <= 0 || polyline.length === 0) {
    return []
  }
  const safeSegments = Math.max(3, Math.floor(segments))
  const deduped: Point2[] = [polyline[0]!]
  for (let i = 1; i < polyline.length; i++) {
    const prev = deduped[deduped.length - 1]!
    const curr = polyline[i]!
    if (Math.hypot(curr[0] - prev[0], curr[1] - prev[1]) > 1e-6) {
      deduped.push(curr)
    }
  }

  if (deduped.length === 1) {
    return [
      createCirclePolygon(deduped[0]!, radius, Math.max(6, safeSegments * 2)),
    ]
  }

  const polygons: Point2[][] = []
  for (let i = 0; i < deduped.length - 1; i++) {
    polygons.push(
      createCapsulePolygon(deduped[i]!, deduped[i + 1]!, radius, safeSegments),
    )
  }
  return polygons
}
