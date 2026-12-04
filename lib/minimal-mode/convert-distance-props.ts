import { convertDistanceEntry } from "./convert-distance-entry"

const DISTANCE_PROP_KEYS = new Set([
  "size",
  "radius",
  "height",
  "innerRadius",
  "outerRadius",
  "roundRadius",
  "startRadius",
  "endRadius",
  "pitch",
  "endOffset",
  "x",
  "y",
  "z",
  "position",
  "offset",
  "center",
  "origin",
  "args",
  "points",
])

export function convertDistanceProps(
  rawProps: Record<string, unknown>,
): Record<string, unknown> {
  let mutated = false
  const converted: Record<string, unknown> = { ...rawProps }

  for (const key of Object.keys(rawProps)) {
    const propEntry = rawProps[key]
    if (propEntry === undefined || propEntry === null) continue

    if (DISTANCE_PROP_KEYS.has(key)) {
      const nextEntry = convertDistanceEntry(propEntry)
      if (nextEntry !== propEntry) {
        converted[key] = nextEntry
        mutated = true
      }
    }
  }

  return mutated ? converted : rawProps
}
