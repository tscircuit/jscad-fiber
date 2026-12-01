import type { MaterialProps } from "../material"
import {
  type TextAlign,
  buildVectorTextPolylines,
  polylineToCapsulePolygons,
} from "../utils/vector-text"
import { withColorProp } from "../wrappers/with-color-prop"
import { withOffsetProp } from "../wrappers/with-offset-prop"
import { withRotationProp } from "../wrappers/with-rotation-prop"
import { ExtrudeLinear } from "./extrude-linear"
import { Polygon } from "./polygon"
import { Union } from "./union"

export type TextProps = {
  text?: string
  children?: string | number
  size?: number
  fontSize?: number
  height?: number
  strokeWidth?: number
  letterSpacing?: number
  lineSpacing?: number
  align?: TextAlign
  segments?: number
} & MaterialProps

const TextBase = ({
  material,
  text,
  children,
  size,
  fontSize,
  height = 2,
  strokeWidth,
  letterSpacing = 0,
  lineSpacing = 1.4,
  align = "left",
  segments = 8,
}: TextProps) => {
  const content = text ?? (children !== undefined ? String(children) : "")
  const charSize = fontSize ?? size ?? 10
  if (!Number.isFinite(charSize) || charSize <= 0) {
    throw new Error("Text size must be a positive finite number")
  }
  if (!Number.isFinite(height) || height < 0) {
    throw new Error("Text height must be a non-negative finite number")
  }
  const stroke = strokeWidth ?? charSize * 0.12
  if (!Number.isFinite(stroke) || stroke <= 0) {
    throw new Error("Text strokeWidth must be a positive finite number")
  }

  const polylines = buildVectorTextPolylines({
    text: content,
    size: charSize,
    letterSpacing,
    lineSpacing,
    align,
  })
  const polygons = polylines.flatMap((polyline) =>
    polylineToCapsulePolygons(polyline, stroke / 2, segments),
  )
  if (polygons.length === 0) return null

  const shapes = polygons.map((points, idx) =>
    height > 0 ? (
      <ExtrudeLinear
        key={idx}
        height={height}
        material={polygons.length === 1 ? material : undefined}
      >
        <Polygon points={points} />
      </ExtrudeLinear>
    ) : (
      <Polygon
        key={idx}
        points={points}
        material={polygons.length === 1 ? material : undefined}
      />
    ),
  )

  if (shapes.length === 1) return shapes[0]
  return <Union material={material}>{shapes}</Union>
}

export const Text = withOffsetProp(withRotationProp(withColorProp(TextBase)))
