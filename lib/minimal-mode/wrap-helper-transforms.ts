import React from "react"
import { processRotation } from "../jscad-fns"
import { normalizeColorRgb } from "./normalize-color-rgb"

type RotationInput = Parameters<typeof processRotation>[0]

export function wrapWithHelperTransforms(
  innerElement: React.ReactElement,
  helperProps: {
    placement: [number, number, number] | null
    rotation: unknown
    color: unknown
    elementKey: React.Key | null
  },
): React.ReactElement {
  let current = innerElement

  if (helperProps.rotation !== undefined) {
    current = React.createElement(
      "rotate",
      { angles: processRotation(helperProps.rotation as RotationInput) },
      current,
    )
  }

  if (helperProps.color !== undefined) {
    current = React.createElement(
      "colorize",
      { color: normalizeColorRgb(helperProps.color as string | number[]) },
      current,
    )
  }

  if (helperProps.placement !== null) {
    current = React.createElement(
      "translate",
      { args: helperProps.placement },
      current,
    )
  }

  if (
    helperProps.elementKey !== null &&
    current.key !== helperProps.elementKey
  ) {
    return React.cloneElement(current, { key: helperProps.elementKey })
  }

  return current
}
