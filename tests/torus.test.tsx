import { expect, test } from "bun:test"
import modeling from "@jscad/modeling"
import { renderToJscadModel, Torus } from "../lib/model"

test("Torus defaults to a full 2*PI revolution matching @jscad/modeling", () => {
  const expected = modeling.primitives.torus({ innerRadius: 1, outerRadius: 4 })
  const model = renderToJscadModel(
    <Torus innerRadius={1} outerRadius={4} />,
    modeling,
  )
  expect(model.geometries).toHaveLength(1)
  expect(modeling.measurements.measureVolume(model.geometries[0])).toBeCloseTo(
    modeling.measurements.measureVolume(expected),
    6,
  )
  expect(modeling.measurements.measureBoundingBox(model.geometries[0])).toEqual(
    [
      [-5, -5, -1],
      [5, 5, 1],
    ],
  )
})
