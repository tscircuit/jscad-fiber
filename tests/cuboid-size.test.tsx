import * as jscad from "@jscad/modeling"
import { expect, test } from "bun:test"
import { Cube, Cuboid, RoundedCuboid } from "lib/jscad-fns"
import { testRender } from "./fixtures/test-render"

const measure = (geometry: any) => {
  const [min, max] = jscad.measurements.measureBoundingBox(geometry)
  return max.map((value: number, i: number) => value - min[i]!)
}

test("Cube, Cuboid and RoundedCuboid accept both size forms", () => {
  const [cuboid] = testRender(<Cuboid size={2} />).flat(Infinity) as any[]
  expect(measure(cuboid)).toEqual([2, 2, 2])

  const [rounded] = testRender(
    <RoundedCuboid size={2} roundRadius={0.2} />,
  ).flat(Infinity) as any[]
  expect(measure(rounded)).toEqual([2, 2, 2])

  const [cube] = testRender(<Cube size={[1, 2, 3]} />).flat(Infinity) as any[]
  expect(measure(cube)).toEqual([1, 2, 3])
})
