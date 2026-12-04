export type DistanceInput = number | string

export type Point3Input =
  | [DistanceInput, DistanceInput, DistanceInput]
  | { x: DistanceInput; y: DistanceInput; z: DistanceInput }

const UNIT_TO_MM: Record<string, number> = {
  mm: 1,
  cm: 10,
  m: 1000,
  um: 0.001,
  µm: 0.001,
  in: 25.4,
  ft: 304.8,
  mil: 0.0254,
  thou: 0.0254,
}

export function parseDistance(measurement: DistanceInput): number {
  if (typeof measurement === "number") return measurement
  if (typeof measurement !== "string") {
    throw new Error(`Invalid distance measurement: ${String(measurement)}`)
  }
  const trimmed = measurement.trim()
  const match = trimmed.match(
    /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*(mm|cm|m|um|µm|in|ft|mil|thou)?$/i,
  )
  if (!match) {
    throw new Error(`Invalid distance measurement: ${measurement}`)
  }
  const numericAmount = Number(match[1])
  const unitKey = (match[2] ?? "mm").toLowerCase()
  const multiplier = UNIT_TO_MM[unitKey]
  if (multiplier === undefined) {
    throw new Error(`Invalid distance unit in measurement: ${measurement}`)
  }
  return numericAmount * multiplier
}
