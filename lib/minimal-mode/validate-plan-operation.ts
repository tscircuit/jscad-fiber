import type { JscadOperation } from "jscad-planner"

export function validatePlanOperation(operation: JscadOperation): void {
  if (!operation || typeof operation.type !== "string") {
    throw new Error(
      "Expected a JSCAD operation; raw Custom geometry is not supported by the plan compiler",
    )
  }
  if ("shape" in operation) validatePlanOperation(operation.shape)
  if ("shapes" in operation) operation.shapes.forEach(validatePlanOperation)
}
