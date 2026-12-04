import React from "react"
import { processRotation } from "../jscad-fns"
import { convertDistanceProps } from "./convert-distance-props"
import { type JscadModeOptions, TRANSFORM_ONLY_TAGS } from "./mode-constants"
import { normalizeColorRgb } from "./normalize-color-rgb"
import { prepareElementsForMode } from "./prepare-elements-for-mode"
import { resolvePlacementVector } from "./resolve-placement-vector"
import { wrapWithHelperTransforms } from "./wrap-helper-transforms"

type RotationInput = Parameters<typeof processRotation>[0]

export function prepareIntrinsicElement(
  input: {
    tagName: string
    rawProps: Record<string, unknown>
    elementKey: React.Key | null
  },
  options: JscadModeOptions,
): React.ReactElement {
  const { tagName, rawProps, elementKey } = input
  const converted = convertDistanceProps(rawProps)
  const normalizedChildren =
    converted.children !== undefined
      ? prepareElementsForMode(converted.children as React.ReactNode, options)
      : undefined

  if (tagName === "translate") {
    const vectorArgs = (converted.args as
      | [number, number, number]
      | undefined) ??
      resolvePlacementVector(converted) ?? [0, 0, 0]
    return React.createElement(
      "translate",
      {
        ...(elementKey !== null ? { key: elementKey } : {}),
        ...(converted.material !== undefined
          ? { material: converted.material }
          : {}),
        args: vectorArgs,
      },
      normalizedChildren,
    )
  }

  if (tagName === "rotate") {
    const resolvedAngles = processRotation(
      (converted.angles ?? converted.rotation) as RotationInput,
    )
    return React.createElement(
      "rotate",
      {
        ...(elementKey !== null ? { key: elementKey } : {}),
        ...(converted.material !== undefined
          ? { material: converted.material }
          : {}),
        angles: resolvedAngles,
      },
      normalizedChildren,
    )
  }

  if (tagName === "colorize") {
    return React.createElement(
      "colorize",
      {
        ...(elementKey !== null ? { key: elementKey } : {}),
        ...(converted.material !== undefined
          ? { material: converted.material }
          : {}),
        color: normalizeColorRgb(converted.color as string | number[]),
      },
      normalizedChildren,
    )
  }

  if (TRANSFORM_ONLY_TAGS.has(tagName)) {
    const { children: _children, ...restIntrinsic } = converted
    return React.createElement(
      tagName,
      elementKey !== null
        ? { ...restIntrinsic, key: elementKey }
        : restIntrinsic,
      normalizedChildren,
    )
  }

  const placement = resolvePlacementVector(converted)
  const {
    position: _position,
    center: _center,
    offset: _offset,
    x: _x,
    y: _y,
    z: _z,
    rotation,
    color,
    children: _children,
    ...intrinsicShapeProps
  } = converted

  const innerIntrinsic = React.createElement(
    tagName,
    intrinsicShapeProps,
    normalizedChildren,
  )
  return wrapWithHelperTransforms(innerIntrinsic, {
    placement,
    rotation,
    color,
    elementKey,
  })
}
