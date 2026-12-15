import { expect, test } from "bun:test"
import modeling from "@jscad/modeling"
import { createJSCADRenderer } from "../lib/renderer"
import { ExtrudeRotate } from "../lib/jscad-fns/extrude-rotate"
import { Rectangle } from "../lib/jscad-fns/rectangle"
import { Translate } from "../lib/jscad-fns/translate"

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
      Number(value.toFixed(6)),
    )
  }
  return [axis(0), axis(1), axis(2)]
}

test("forwards startAngle and segments to the extrudeRotate call", () => {
  const geometry = renderSolid(
    <ExtrudeRotate angle={Math.PI / 2} startAngle={Math.PI / 2} segments={48}>
      <Translate offset={[3, 0, 0]}>
        <Rectangle size={[1, 1]} />
      </Translate>
    </ExtrudeRotate>,
  )

  expect(geometry.polygons).toHaveLength(100)
  expect(bounds(geometry)).toEqual([
    [-3.5, 0],
    [0, 3.5],
    [-0.5, 0.5],
  ])
})

test("leaves the JSCAD defaults in place when startAngle and segments are omitted", () => {
  const geometry = renderSolid(
    <ExtrudeRotate angle={Math.PI / 2}>
      <Translate offset={[3, 0, 0]}>
        <Rectangle size={[1, 1]} />
      </Translate>
    </ExtrudeRotate>,
  )

  expect(geometry.polygons).toHaveLength(28)
  expect(bounds(geometry)).toEqual([
    [0, 3.5],
    [0, 3.5],
    [-0.5, 0.5],
  ])
})
