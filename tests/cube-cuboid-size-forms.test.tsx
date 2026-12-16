import { expect, test } from "bun:test"
import modeling from "@jscad/modeling"
import { Cube, Cuboid, RoundedCuboid, renderToJscadModel } from "../lib/model"

const dims = (node: any) => {
  const model = renderToJscadModel(node, modeling)
  const bounds = modeling.measurements.measureBoundingBox(
    model.geometries[0] as modeling.geometries.geom3.Geom3,
  )
  return [
    bounds[1][0] - bounds[0][0],
    bounds[1][1] - bounds[0][1],
    bounds[1][2] - bounds[0][2],
  ]
}

test("Cube accepts both documented size forms", () => {
  expect(dims(<Cube size={10} />)).toEqual([10, 10, 10])
  expect(dims(<Cube size={[1, 2, 3]} />)).toEqual([1, 2, 3])
})

test("Cuboid and RoundedCuboid accept a single number", () => {
  expect(dims(<Cuboid size={2} />)).toEqual([2, 2, 2])
  expect(dims(<RoundedCuboid size={2} roundRadius={0.2} />)).toEqual([2, 2, 2])
})
