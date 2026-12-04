import type React from "react"
import {
  Circle,
  Colorize,
  Cube,
  Cuboid,
  Custom,
  Cylinder,
  CylinderElliptic,
  Ellipsoid,
  ExtrudeFromSlices,
  ExtrudeHelical,
  ExtrudeLinear,
  ExtrudeRectangular,
  ExtrudeRotate,
  GeodesicSphere,
  Hull,
  HullChain,
  Material,
  Polygon,
  Project,
  Rectangle,
  Rotate,
  RoundedCuboid,
  RoundedCylinder,
  Sphere,
  Subtract,
  Torus,
  Translate,
  Union,
} from "../jscad-fns"
import type { MaterialOptions } from "../material"

export interface JscadModeOptions {
  minimal?: boolean
}

export interface MinimalKernel {
  primitives?: object
  extrusions?: object
  booleans?: object
  transforms?: object
  colors?: object
  hulls?: object
  materials?: {
    applyMaterial: (material: MaterialOptions, shape: never) => unknown
  }
}

export type AnyComponentFn = (
  componentProps: Record<string, unknown>,
) => React.ReactNode

export const BUILTIN_COMPONENT_TO_TAG = new Map<unknown, string>([
  [Cube, "cube"],
  [Cuboid, "cuboid"],
  [Sphere, "sphere"],
  [Cylinder, "cylinder"],
  [RoundedCuboid, "roundedCuboid"],
  [RoundedCylinder, "roundedCylinder"],
  [CylinderElliptic, "cylinderElliptic"],
  [Ellipsoid, "ellipsoid"],
  [GeodesicSphere, "geodesicSphere"],
  [Torus, "torus"],
  [Circle, "circle"],
  [Rectangle, "rectangle"],
  [Polygon, "jscadPolygon"],
  [ExtrudeLinear, "extrudeLinear"],
  [ExtrudeRotate, "extrudeRotate"],
  [ExtrudeRectangular, "extrudeRectangular"],
  [ExtrudeHelical, "extrudeHelical"],
  [ExtrudeFromSlices, "extrudeFromSlices"],
  [Project, "project"],
  [Union, "union"],
  [Subtract, "subtract"],
  [Hull, "hull"],
  [HullChain, "hullChain"],
  [Custom, "custom"],
  [Translate, "translate"],
  [Rotate, "rotate"],
  [Colorize, "colorize"],
  [Material, "applyMaterial"],
])

export const BUILTIN_SHAPE_COMPONENTS = new Set<unknown>([
  Cube,
  Cuboid,
  Sphere,
  Cylinder,
  RoundedCuboid,
  RoundedCylinder,
  CylinderElliptic,
  Ellipsoid,
  GeodesicSphere,
  Torus,
  Circle,
  Rectangle,
  Polygon,
  ExtrudeLinear,
  ExtrudeRotate,
  ExtrudeRectangular,
  ExtrudeHelical,
  ExtrudeFromSlices,
  Project,
  Union,
  Subtract,
  Hull,
  HullChain,
  Custom,
])

export const TRANSFORM_ONLY_TAGS = new Set([
  "translate",
  "rotate",
  "colorize",
  "applyMaterial",
])

export const HELPER_ONLY_MINIMAL_KEYS = new Set([
  "position",
  "x",
  "y",
  "z",
  "key",
])

export const helperComponentCache = new WeakMap<
  AnyComponentFn,
  AnyComponentFn
>()
export const minimalComponentCache = new WeakMap<
  AnyComponentFn,
  AnyComponentFn
>()
