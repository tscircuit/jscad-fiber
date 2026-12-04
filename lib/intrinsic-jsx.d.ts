import type * as FN from "./jscad-fns"
import type { MaterialOptions, MaterialProps } from "./material"
import type { DistanceInput, Point3Input } from "./utils/parse-distance"

type HelperPlacementProps = {
  position?: Point3Input
  center?: Point3Input
  offset?: Point3Input
  x?: DistanceInput
  y?: DistanceInput
  z?: DistanceInput
  rotation?: FN.RotationValue
  color?: [number, number, number] | string
}

type CommonProps = { key?: any } & MaterialProps & HelperPlacementProps

type WithDistanceFields<T> = {
  [K in keyof T]: T[K] extends [number, number, number]
    ? [DistanceInput, DistanceInput, DistanceInput]
    : T[K] extends number | [number, number, number]
      ? DistanceInput | [DistanceInput, DistanceInput, DistanceInput]
      : T[K] extends [number, number]
        ? [DistanceInput, DistanceInput]
        : T[K] extends number
          ? DistanceInput
          : T[K] extends number | undefined
            ? DistanceInput | undefined
            : T[K]
}

export interface JscadElements {
  applyMaterial: { material: MaterialOptions; children: React.ReactNode }
  project: WithDistanceFields<FN.ProjectProps> & CommonProps
  extrudeRectangular: WithDistanceFields<FN.ExtrudeRectangularProps> &
    CommonProps
  extrudeRotate: FN.ExtrudeRotateProps & CommonProps
  extrudeHelical: WithDistanceFields<FN.ExtrudeHelicalProps> & CommonProps
  extrudeLinear: WithDistanceFields<FN.ExtrudeLinearProps> & CommonProps
  roundedCuboid: WithDistanceFields<FN.RoundedCuboidProps> & CommonProps
  geodesicSphere: WithDistanceFields<FN.GeodesicSphereProps> & CommonProps
  roundedCylinder: WithDistanceFields<FN.RoundedCylinderProps> & CommonProps
  cylinderElliptic: WithDistanceFields<FN.CylinderEllipticProps> & CommonProps
  jscadPolygon: FN.PolygonProps & CommonProps
  colorize: FN.ColorizeProps & CommonProps
  subtract: FN.SubtractProps & CommonProps
  extrudeFromSlices: {
    numberOfSlices?: number
    capStart?: boolean
    capEnd?: boolean
    close?: boolean
    repair?: boolean
    baseSlice?: FN.Slice
    callback?: (progress: number, count: number, base: Slice) => Slice
  } & CommonProps
  sphere: WithDistanceFields<FN.SphereProps> & CommonProps
  jscadSphere: WithDistanceFields<FN.SphereProps> & CommonProps
  cuboid: WithDistanceFields<FN.CuboidProps> & CommonProps
  cube: WithDistanceFields<FN.CubeProps> & CommonProps
  ellipsoid: WithDistanceFields<FN.EllipsoidProps> & CommonProps
  cylinder: WithDistanceFields<FN.CylinderProps> & CommonProps
  torus: WithDistanceFields<FN.TorusProps> & CommonProps
  custom: FN.CustomProps & CommonProps
  union: FN.UnionProps & CommonProps
  circle: WithDistanceFields<FN.CircleProps> & CommonProps
  jscadCircle: WithDistanceFields<FN.CircleProps> & CommonProps
  rectangle: WithDistanceFields<FN.RectangleProps> & CommonProps
  hull: FN.HullProps & CommonProps
  hullChain: FN.HullChainProps & CommonProps
  rotate: { angles: [number, number, number]; children: any } & CommonProps
  translate: { args: [number, number, number]; children: any } & CommonProps
}

declare module "react" {
  namespace JSX {
    interface IntrinsicElements extends JscadElements {}
  }
}
declare module "react/jsx-runtime" {
  namespace JSX {
    interface IntrinsicElements extends JscadElements {}
  }
}
