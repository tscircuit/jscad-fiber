import { parseDistance, type DistanceInput } from "../utils/parse-distance"

export function convertDistanceEntry(entry: unknown): unknown {
  if (typeof entry === "number" || typeof entry === "string") {
    return parseDistance(entry)
  }
  if (Array.isArray(entry)) {
    return entry.map((coordinate) => convertDistanceEntry(coordinate))
  }
  if (entry && typeof entry === "object") {
    const record = entry as Record<string, DistanceInput | undefined>
    if ("x" in record || "y" in record || "z" in record) {
      return {
        ...record,
        ...(record.x !== undefined ? { x: parseDistance(record.x) } : {}),
        ...(record.y !== undefined ? { y: parseDistance(record.y) } : {}),
        ...(record.z !== undefined ? { z: parseDistance(record.z) } : {}),
      }
    }
  }
  return entry
}
