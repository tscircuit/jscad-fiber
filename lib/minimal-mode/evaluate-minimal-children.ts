import React from "react"
import { evaluateMinimalInstance } from "./evaluate-minimal-instance"
import type { MinimalKernel } from "./mode-constants"

export function evaluateMinimalChildren(
  childInput: React.ReactNode,
  kernel: MinimalKernel,
): unknown[] {
  if (childInput == null || typeof childInput === "boolean") return []
  if (Array.isArray(childInput)) {
    return childInput.flatMap((child) => evaluateMinimalChildren(child, kernel))
  }
  if (!React.isValidElement(childInput)) {
    throw new Error("Expected JSCAD elements, not text or arbitrary objects")
  }
  const evaluated = evaluateMinimalInstance(
    {
      elementType: childInput.type,
      rawProps: (childInput.props ?? {}) as Record<string, unknown>,
    },
    kernel,
  )
  return Array.isArray(evaluated)
    ? evaluated.flat(Infinity)
    : evaluated == null
      ? []
      : [evaluated]
}
