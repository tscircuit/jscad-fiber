import { parseDistance, type DistanceInput } from "../utils/parse-distance"

export function resolvePlacementVector(
  rawProps: Record<string, unknown>,
): [number, number, number] | null {
  const hasExplicitPlacement =
    rawProps.position !== undefined ||
    rawProps.center !== undefined ||
    rawProps.offset !== undefined ||
    rawProps.x !== undefined ||
    rawProps.y !== undefined ||
    rawProps.z !== undefined

  if (!hasExplicitPlacement) return null

  const candidate = rawProps.position ?? rawProps.center ?? rawProps.offset
  let baseVector: [number, number, number] = [0, 0, 0]

  if (Array.isArray(candidate)) {
    baseVector = [
      parseDistance((candidate[0] ?? 0) as DistanceInput),
      parseDistance((candidate[1] ?? 0) as DistanceInput),
      parseDistance((candidate[2] ?? 0) as DistanceInput),
    ]
  } else if (candidate && typeof candidate === "object") {
    const coords = candidate as Record<string, DistanceInput | undefined>
    baseVector = [
      coords.x !== undefined ? parseDistance(coords.x) : 0,
      coords.y !== undefined ? parseDistance(coords.y) : 0,
      coords.z !== undefined ? parseDistance(coords.z) : 0,
    ]
  }

  return [
    rawProps.x !== undefined
      ? parseDistance(rawProps.x as DistanceInput)
      : baseVector[0],
    rawProps.y !== undefined
      ? parseDistance(rawProps.y as DistanceInput)
      : baseVector[1],
    rawProps.z !== undefined
      ? parseDistance(rawProps.z as DistanceInput)
      : baseVector[2],
  ]
}
