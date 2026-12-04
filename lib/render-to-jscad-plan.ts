import { Fragment, type ReactNode } from "react"
import { jscadPlanner, type JscadOperation } from "jscad-planner"
import { createHostConfig } from "./create-host-config"
import type { JSCADModule } from "./jscad-primitives"
import {
  evaluateMinimalChildren,
  prepareElementsForMode,
  validatePlanOperation,
  validateSerializablePlan,
  type JscadModeOptions,
} from "./minimal-mode"
export type JscadPlanOperation = JscadOperation

const planner = {
  ...jscadPlanner,
  primitives: {
    ...jscadPlanner.primitives,
    rectangle: ({ size: [width, height] }: { size: [number, number] }) => {
      if (![width, height].every((n) => Number.isFinite(n) && n > 0)) {
        throw new Error("Rectangles require two positive finite dimensions")
      }
      return jscadPlanner.primitives.polygon({
        points: [
          [-width / 2, -height / 2],
          [width / 2, -height / 2],
          [width / 2, height / 2],
          [-width / 2, height / 2],
        ],
      })
    },
  },
}

const plannerModule: JSCADModule = Object.assign({}, planner) as never
const host = createHostConfig(plannerModule, {
  preserveReferences: true,
})

/** Compile pure function components/Fragments into a serializable JSCAD plan. */
export function renderToJscadPlan(
  element: ReactNode,
  options: JscadModeOptions = {},
): JscadPlanOperation {
  const result = options.minimal
    ? evaluateMinimalChildren(element, planner)
    : host.createInstance(
        Fragment as never,
        { children: prepareElementsForMode(element, options) },
        [],
        planner,
        null,
      )
  const roots = (
    Array.isArray(result) ? result.flat(Infinity) : [result]
  ).filter(Boolean)
  if (!roots.length) throw new Error("Cannot compile an empty JSCAD plan")
  const plan: JscadOperation =
    roots.length === 1 ? roots[0] : { type: "union", shapes: roots }
  validatePlanOperation(plan)
  validateSerializablePlan(plan)
  return plan
}
