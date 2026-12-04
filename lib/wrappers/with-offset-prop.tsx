import { Translate } from "../jscad-fns/translate"
import type { DistanceInput, Point3Input } from "../utils/parse-distance"

export interface CenterProps {
  center?: Point3Input
  offset?: Point3Input
  position?: Point3Input
  x?: DistanceInput
  y?: DistanceInput
  z?: DistanceInput
}

export type WithDistancePropTypes<P> = {
  [K in keyof P]: P[K] extends [number, number, number]
    ? [DistanceInput, DistanceInput, DistanceInput]
    : P[K] extends number | [number, number, number]
      ? DistanceInput | [DistanceInput, DistanceInput, DistanceInput]
      : P[K] extends [number, number]
        ? [DistanceInput, DistanceInput]
        : P[K] extends number
          ? DistanceInput
          : P[K] extends number | undefined
            ? DistanceInput | undefined
            : P[K]
}

export function withOffsetProp<P extends object>(
  WrappedComponent: React.ComponentType<P>,
): React.ComponentType<WithDistancePropTypes<P> & CenterProps> {
  // Create a new component that includes the color prop
  const WithOffset = ((props: P & CenterProps) => {
    const { center, offset, ...restProps } = props
    if (!center && !offset) {
      return <WrappedComponent {...(restProps as P)} />
    }

    return (
      <Translate offset={(center || offset) as never}>
        <WrappedComponent {...(restProps as P)} />
      </Translate>
    )
  }) as React.ComponentType<WithDistancePropTypes<P> & CenterProps>

  // Set the display name for easier debugging
  WithOffset.displayName = `WithOffset(${
    WrappedComponent.displayName || WrappedComponent.name || "Component"
  })`

  return WithOffset
}
