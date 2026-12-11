import * as jscad from "@jscad/modeling"
import { expect, test } from "bun:test"
import { ExtrudeRotate, Translate, Rectangle } from "lib/jscad-fns"
import { testRender } from "./fixtures/test-render"

test("ExtrudeRotate forwards startAngle and segments to JSCAD", () => {
  const options = { angle: Math.PI / 2, startAngle: Math.PI / 2, segments: 48 }
  const [rendered] = testRender(
    <ExtrudeRotate {...options}>
      <Translate offset={[3, 0, 0]}>
        <Rectangle size={[1, 1]} />
      </Translate>
    </ExtrudeRotate>,
  ).flat(Infinity) as any[]

  const profile = jscad.transforms.translate(
    [3, 0, 0],
    jscad.primitives.rectangle({ size: [1, 1] }),
  )
  const expected = jscad.extrusions.extrudeRotate(options, profile)

  expect(rendered.polygons.length).toBe(expected.polygons.length)
  const bounds = (geometry: any): number[][] =>
    jscad.measurements
      .measureBoundingBox(geometry)
      .map((corner) => corner.map((value) => Number(value.toFixed(6))))
  expect(bounds(rendered)).toEqual(bounds(expected))
})
