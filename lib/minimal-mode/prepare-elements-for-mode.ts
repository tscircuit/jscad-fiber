import React from "react"
import {
  Colorize,
  Material,
  Rotate,
  Translate,
  processRotation,
} from "../jscad-fns"
import { convertDistanceProps } from "./convert-distance-props"
import {
  type AnyComponentFn,
  BUILTIN_COMPONENT_TO_TAG,
  BUILTIN_SHAPE_COMPONENTS,
  type JscadModeOptions,
  helperComponentCache,
  minimalComponentCache,
} from "./mode-constants"
import { normalizeColorRgb } from "./normalize-color-rgb"
import { prepareIntrinsicElement } from "./prepare-intrinsic-element"
import { resolvePlacementVector } from "./resolve-placement-vector"
import { wrapWithHelperTransforms } from "./wrap-helper-transforms"

type RotationInput = Parameters<typeof processRotation>[0]

export function prepareElementsForMode(
  node: React.ReactNode,
  options: JscadModeOptions = {},
): React.ReactNode {
  if (node == null || typeof node === "boolean") return node
  if (typeof node === "string" || typeof node === "number") return node

  if (Array.isArray(node)) {
    return node.map((child) => prepareElementsForMode(child, options))
  }

  if (!React.isValidElement(node)) return node

  const rawProps = (node.props ?? {}) as Record<string, unknown>
  const elementKey = node.key
  const isFragment =
    node.type === React.Fragment ||
    (typeof node.type === "symbol" &&
      String(node.type).includes("react.fragment"))

  if (isFragment) {
    const normalizedChildren =
      "children" in rawProps
        ? prepareElementsForMode(rawProps.children as React.ReactNode, options)
        : undefined
    return React.createElement(
      React.Fragment,
      elementKey !== null ? { key: elementKey } : null,
      normalizedChildren,
    )
  }

  if (options.minimal) {
    if (typeof node.type === "function") {
      const mappedTag = BUILTIN_COMPONENT_TO_TAG.get(node.type)
      if (mappedTag) {
        const { children, ...restProps } = rawProps
        const nextProps =
          elementKey !== null ? { ...restProps, key: elementKey } : restProps
        const normalizedChildren =
          children !== undefined
            ? prepareElementsForMode(children as React.ReactNode, options)
            : undefined
        return React.createElement(mappedTag, nextProps, normalizedChildren)
      }
      const componentFn = node.type as AnyComponentFn
      let wrappedMinimal = minimalComponentCache.get(componentFn)
      if (!wrappedMinimal) {
        wrappedMinimal = (componentProps: Record<string, unknown>) =>
          prepareElementsForMode(componentFn(componentProps), { minimal: true })
        minimalComponentCache.set(componentFn, wrappedMinimal)
      }
      const nextProps =
        elementKey !== null ? { ...rawProps, key: elementKey } : rawProps
      return React.createElement(wrappedMinimal, nextProps)
    }

    if ("children" in rawProps && rawProps.children !== undefined) {
      const { children, ...restProps } = rawProps
      const nextProps =
        elementKey !== null ? { ...restProps, key: elementKey } : restProps
      return React.createElement(
        node.type,
        nextProps,
        prepareElementsForMode(children as React.ReactNode, options),
      )
    }
    return node
  }

  if (typeof node.type === "function") {
    if (node.type === Translate) {
      const converted = convertDistanceProps(rawProps)
      const placement = resolvePlacementVector(converted) ?? [0, 0, 0]
      const normalizedChildren = prepareElementsForMode(
        converted.children as React.ReactNode,
        options,
      )
      return React.createElement(
        "translate",
        {
          ...(elementKey !== null ? { key: elementKey } : {}),
          ...(converted.material !== undefined
            ? { material: converted.material }
            : {}),
          args: placement,
        },
        normalizedChildren,
      )
    }

    if (node.type === Rotate) {
      const converted = convertDistanceProps(rawProps)
      const placement = resolvePlacementVector(converted)
      const resolvedAngles = processRotation(
        (converted.rotation ?? converted.angles) as RotationInput,
      )
      const normalizedChildren = prepareElementsForMode(
        converted.children as React.ReactNode,
        options,
      )
      const innerRotate = React.createElement(
        "rotate",
        {
          ...(converted.material !== undefined
            ? { material: converted.material }
            : {}),
          angles: resolvedAngles,
        },
        normalizedChildren,
      )
      return wrapWithHelperTransforms(innerRotate, {
        placement,
        rotation: undefined,
        color: converted.color,
        elementKey,
      })
    }

    if (node.type === Colorize || node.type === Material) {
      const converted = convertDistanceProps(rawProps)
      const placement = resolvePlacementVector(converted)
      const normalizedChildren = prepareElementsForMode(
        converted.children as React.ReactNode,
        options,
      )
      const innerWrapper =
        node.type === Colorize
          ? React.createElement(
              "colorize",
              {
                ...(converted.material !== undefined
                  ? { material: converted.material }
                  : {}),
                color: normalizeColorRgb(converted.color as string | number[]),
              },
              normalizedChildren,
            )
          : React.createElement(
              "applyMaterial",
              {
                material: {
                  ...(converted.color !== undefined
                    ? { color: converted.color }
                    : {}),
                  ...(converted.metalness !== undefined
                    ? { metalness: converted.metalness }
                    : {}),
                  ...(converted.roughness !== undefined
                    ? { roughness: converted.roughness }
                    : {}),
                  ...(converted.emissive !== undefined
                    ? { emissive: converted.emissive }
                    : {}),
                  ...(converted.opacity !== undefined
                    ? { opacity: converted.opacity }
                    : {}),
                },
              },
              normalizedChildren,
            )
      return wrapWithHelperTransforms(innerWrapper, {
        placement,
        rotation: converted.rotation,
        color: undefined,
        elementKey,
      })
    }

    if (BUILTIN_SHAPE_COMPONENTS.has(node.type)) {
      const mappedTag = BUILTIN_COMPONENT_TO_TAG.get(node.type)
      const converted = convertDistanceProps(rawProps)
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
        children,
        ...shapeProps
      } = converted
      const normalizedChildren =
        children !== undefined
          ? prepareElementsForMode(children as React.ReactNode, options)
          : undefined
      const innerShape = mappedTag
        ? React.createElement(mappedTag, shapeProps, normalizedChildren)
        : React.createElement(
            node.type as AnyComponentFn,
            shapeProps,
            normalizedChildren,
          )
      return wrapWithHelperTransforms(innerShape, {
        placement,
        rotation,
        color,
        elementKey,
      })
    }

    const userComponentFn = node.type as AnyComponentFn
    let wrappedHelper = helperComponentCache.get(userComponentFn)
    if (!wrappedHelper) {
      wrappedHelper = (componentProps: Record<string, unknown>) =>
        prepareElementsForMode(userComponentFn(componentProps), {
          minimal: false,
        })
      helperComponentCache.set(userComponentFn, wrappedHelper)
    }
    const nextUserProps =
      elementKey !== null ? { ...rawProps, key: elementKey } : rawProps
    return React.createElement(wrappedHelper, nextUserProps)
  }

  if (typeof node.type === "string") {
    return prepareIntrinsicElement(
      { tagName: node.type, rawProps, elementKey },
      options,
    )
  }

  return node
}
