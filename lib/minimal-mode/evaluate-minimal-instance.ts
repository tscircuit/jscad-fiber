import React from "react"
import { materials, preserveMaterial, type MaterialOptions } from "../material"
import { singleElementUnnest } from "../utils/singleElementUnnest"
import { evaluateMinimalChildren } from "./evaluate-minimal-children"
import {
  type AnyComponentFn,
  BUILTIN_COMPONENT_TO_TAG,
  HELPER_ONLY_MINIMAL_KEYS,
  type MinimalKernel,
} from "./mode-constants"

type PrimitiveMap = Record<
  string,
  ((options: Record<string, unknown>) => unknown) | undefined
>
type ExtrusionMap = Record<
  string,
  (options: Record<string, unknown>, geometry: unknown) => unknown
>
type BooleanMap = Record<string, (...shapes: unknown[]) => unknown>
type TransformMap = Record<
  string,
  (vectorOrAngles: [number, number, number], shape: unknown) => unknown
>
type ColorMap = Record<string, (color: unknown, shape: unknown) => unknown>

export function evaluateMinimalInstance(
  input: {
    elementType: unknown
    rawProps: Record<string, unknown>
  },
  kernel: MinimalKernel,
): unknown {
  const { elementType, rawProps } = input
  const isFragment =
    elementType === React.Fragment ||
    (typeof elementType === "symbol" &&
      String(elementType).includes("react.fragment"))

  if (isFragment) {
    return evaluateMinimalChildren(rawProps.children as React.ReactNode, kernel)
  }

  if (typeof elementType === "function") {
    const mappedTag = BUILTIN_COMPONENT_TO_TAG.get(elementType)
    if (mappedTag) {
      return evaluateMinimalInstance(
        { elementType: mappedTag, rawProps },
        kernel,
      )
    }
    const rendered = (elementType as AnyComponentFn)(rawProps)
    return evaluateMinimalChildren(rendered, kernel)
  }

  if (typeof elementType !== "string") {
    throw new Error(`Unknown element type: ${String(elementType)}`)
  }

  const directOptions: Record<string, unknown> = {}
  for (const [propKey, propSetting] of Object.entries(rawProps)) {
    if (
      propKey === "children" ||
      propKey === "material" ||
      HELPER_ONLY_MINIMAL_KEYS.has(propKey) ||
      propSetting === undefined
    ) {
      continue
    }
    directOptions[propKey] = propSetting
  }

  const applyMaterialFn: (material: MaterialOptions, shape: object) => unknown =
    kernel.materials
      ? (kernel.materials.applyMaterial as never)
      : materials.applyMaterial

  const primitiveName =
    elementType === "jscadSphere"
      ? "sphere"
      : elementType === "jscadPolygon"
        ? "polygon"
        : elementType === "jscadCircle"
          ? "circle"
          : elementType

  const primitives = (kernel.primitives ?? {}) as PrimitiveMap
  let geometry: unknown

  if (typeof primitives[primitiveName] === "function") {
    geometry = primitives[primitiveName]!(directOptions)
  } else {
    const extrusions = (kernel.extrusions ?? {}) as ExtrusionMap
    const booleans = (kernel.booleans ?? {}) as BooleanMap
    const transforms = (kernel.transforms ?? {}) as TransformMap
    const colors = (kernel.colors ?? {}) as ColorMap
    const hulls = (kernel.hulls ?? {}) as BooleanMap

    switch (elementType) {
      case "applyMaterial":
        return evaluateMinimalChildren(
          rawProps.children as React.ReactNode,
          kernel,
        ).map((shape) =>
          applyMaterialFn(
            rawProps.material as MaterialOptions,
            shape as object,
          ),
        )
      case "extrudeLinear":
      case "extrudeRotate":
      case "extrudeRectangular":
      case "extrudeHelical": {
        const childShapes = evaluateMinimalChildren(
          rawProps.children as React.ReactNode,
          kernel,
        )
        if (!childShapes.length) return []
        const extruded = extrusions[elementType](
          directOptions,
          singleElementUnnest(childShapes as never[]),
        )
        geometry = preserveMaterial((childShapes[0] ?? {}) as object, extruded)
        break
      }
      case "extrudeFromSlices": {
        const { baseSlice, ...sliceOptions } = directOptions
        geometry = extrusions.extrudeFromSlices(sliceOptions, baseSlice)
        break
      }
      case "project": {
        const childShapes = evaluateMinimalChildren(
          rawProps.children as React.ReactNode,
          kernel,
        )
        if (!childShapes.length) return []
        const projected = extrusions.project(
          directOptions,
          singleElementUnnest(childShapes as never[]),
        )
        geometry = preserveMaterial((childShapes[0] ?? {}) as object, projected)
        break
      }
      case "colorize": {
        const childShapes = evaluateMinimalChildren(
          rawProps.children as React.ReactNode,
          kernel,
        )
        geometry = childShapes.map((shape) =>
          preserveMaterial(
            shape as object,
            colors.colorize(directOptions.color, shape),
          ),
        )
        break
      }
      case "translate": {
        const childShapes = evaluateMinimalChildren(
          rawProps.children as React.ReactNode,
          kernel,
        )
        const vector = (directOptions.offset ?? directOptions.args) as [
          number,
          number,
          number,
        ]
        geometry = childShapes.map((shape) =>
          preserveMaterial(
            shape as object,
            transforms.translate(vector, shape),
          ),
        )
        break
      }
      case "rotate": {
        const childShapes = evaluateMinimalChildren(
          rawProps.children as React.ReactNode,
          kernel,
        )
        const angles = (directOptions.angles ?? directOptions.rotation) as [
          number,
          number,
          number,
        ]
        geometry = childShapes.map((shape) =>
          preserveMaterial(shape as object, transforms.rotate(angles, shape)),
        )
        break
      }
      case "union": {
        const childShapes = evaluateMinimalChildren(
          rawProps.children as React.ReactNode,
          kernel,
        )
        if (!childShapes.length) return []
        geometry =
          childShapes.length === 1
            ? childShapes[0]
            : booleans.union(...childShapes)
        break
      }
      case "subtract": {
        const groups = React.Children.toArray(
          rawProps.children as React.ReactNode,
        )
          .map((child) => evaluateMinimalChildren(child, kernel))
          .filter((group) => group.length)
        if (!groups.length) return []
        const [bases, ...remaining] = groups
        if (bases.length !== 1) {
          throw new Error("Subtract requires exactly one solid base")
        }
        const cutters = remaining.flat()
        const difference = cutters.length
          ? booleans.subtract(bases[0], ...cutters)
          : bases[0]
        geometry = preserveMaterial(bases[0] as object, difference)
        break
      }
      case "hull":
      case "hullChain": {
        const childShapes = evaluateMinimalChildren(
          rawProps.children as React.ReactNode,
          kernel,
        )
        if (!childShapes.length) return []
        geometry =
          childShapes.length === 1
            ? childShapes[0]
            : hulls[elementType](...childShapes)
        break
      }
      case "custom":
        geometry = directOptions.geometry
        break
      default:
        throw new Error(`Unknown element type: ${elementType}`)
    }
  }

  if (rawProps.material) {
    const mat = rawProps.material as MaterialOptions
    return Array.isArray(geometry)
      ? geometry.map((shape) => applyMaterialFn(mat, shape as object))
      : applyMaterialFn(mat, geometry as object)
  }

  return geometry
}
