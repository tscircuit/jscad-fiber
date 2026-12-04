export function validateSerializablePlan(entry: unknown): void {
  if (
    typeof entry === "function" ||
    typeof entry === "symbol" ||
    typeof entry === "bigint" ||
    (typeof entry === "number" && !Number.isFinite(entry))
  ) {
    throw new Error("JSCAD plans must contain finite, JSON-serializable values")
  }
  if (Array.isArray(entry)) entry.forEach(validateSerializablePlan)
  else if (entry && typeof entry === "object")
    Object.values(entry).forEach(validateSerializablePlan)
}
