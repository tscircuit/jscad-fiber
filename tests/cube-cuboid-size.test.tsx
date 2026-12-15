import { expect, test } from "bun:test"
import modeling from "@jscad/modeling"
import { createJSCADRenderer } from "../lib/renderer"
import { Cube } from "../lib/jscad-fns/cube"
import { Cuboid } from "../lib/jscad-fns/cuboid"
import { RoundedCuboid } from "../lib/jscad-fns/rounded-cuboid"

function renderSolid(element: React.ReactElement) {
  const container: any[] = []
  createJSCADRenderer(modeling as any)
    .createJSCADRoot(container)
    .render(element)
  return container[0]
}

function bounds(geometry: any) {
  const points = geometry.polygons.flatMap((polygon: any) => polygon.vertices)
  const axis = (index: number) => {
    const values = points.map((point: number[]) => point[index])
    return [Math.min(...values), Math.max(...values)].map((value) =>
      Number(value.toFixed(4)),
    )
  }
  return [axis(0), axis(1), axis(2)]
}

test("a Cube with an [x, y, z] size renders a box of those dimensions", () => {
  const geometry = renderSolid(<Cube size={[1, 2, 3]} />)

  expect(bounds(geometry)).toEqual([
    [-0.5, 0.5],
    [-1, 1],
    [-1.5, 1.5],
  ])
})

test("a Cuboid with a single number size renders a cube of that size", () => {
  const geometry = renderSolid(<Cuboid size={2} />)

  expect(bounds(geometry)).toEqual([
    [-1, 1],
    [-1, 1],
    [-1, 1],
  ])
})

test("a RoundedCuboid with a single number size renders a cube of that size", () => {
  const geometry = renderSolid(<RoundedCuboid size={2} roundRadius={0.2} />)

  expect(bounds(geometry)).toEqual([
    [-1, 1],
    [-1, 1],
    [-1, 1],
  ])
})

test("a number sized Cube and an array sized Cuboid are unchanged", () => {
  expect(bounds(renderSolid(<Cube size={2} />))).toEqual([
    [-1, 1],
    [-1, 1],
    [-1, 1],
  ])
  expect(bounds(renderSolid(<Cuboid size={[1, 2, 3]} />))).toEqual([
    [-0.5, 0.5],
    [-1, 1],
    [-1.5, 1.5],
  ])
})
