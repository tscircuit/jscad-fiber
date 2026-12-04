import { Fragment, type ReactNode } from "react"
import type * as Modeling from "@jscad/modeling"
import { withReferences } from "@tscircuit/jscad"
import { createHostConfig } from "./create-host-config"
import type { JSCADModule } from "./jscad-primitives"
import {
  evaluateMinimalChildren,
  prepareElementsForMode,
  type JscadModeOptions,
} from "./minimal-mode"
import type { JscadModel, NativeGeometry } from "./model-types"

export type {
  NativeGeometry,
  JscadReferenceFeature,
  JscadModel,
} from "./model-types"

export type RenderToJscadModelTarget =
  | typeof Modeling
  | ({ jscad: typeof Modeling } & JscadModeOptions)

/** Evaluate pure JSX once using a reference-aware native kernel. */
export function renderToJscadModel(
  element: ReactNode,
  target: RenderToJscadModelTarget,
): JscadModel {
  const hasWrapperConfig = "jscad" in target
  const jscad = hasWrapperConfig ? target.jscad : target
  const minimal = hasWrapperConfig ? Boolean(target.minimal) : false

  if (minimal) {
    const shapes = evaluateMinimalChildren(element, jscad).filter(
      Boolean,
    ) as NativeGeometry[]
    return { geometries: shapes, referenceFeatures: {} }
  }

  const kernel = withReferences(jscad)
  const kernelModule: JSCADModule = Object.assign({}, kernel) as never
  const host = createHostConfig(kernelModule)
  const result = host.createInstance(
    Fragment as never,
    { children: prepareElementsForMode(element, { minimal: false }) },
    [],
    kernel,
    null,
  )
  const shapes: NativeGeometry[] = (
    Array.isArray(result) ? result.flat(Infinity) : [result]
  ).filter(Boolean)
  const referenceFeatures = kernel.references.collect(shapes)
  const geometries = shapes.filter(
    (shape) =>
      !kernel.geometries.geom3.isA(shape) ||
      (shape as Modeling.geometries.geom3.Geom3).polygons.length > 0 ||
      kernel.references.list(shape).length === 0,
  )
  return { geometries, referenceFeatures }
}
