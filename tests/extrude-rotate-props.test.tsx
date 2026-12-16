import { expect, test } from "bun:test"
import modeling from "@jscad/modeling"
import {
  ExtrudeRotate,
  Rectangle,
  Translate,
  renderToJscadModel,
} from "../lib/model"

test("ExtrudeRotate honours startAngle and segments", () => {
  const model = renderToJscadModel(
    <ExtrudeRotate angle={Math.PI / 2} startAngle={Math.PI / 2} segments={48}>
      <Translate offset={[3, 0, 0]}>
        <Rectangle size={[1, 1]} />
      </Translate>
    </ExtrudeRotate>,
    modeling,
  )

  const geometry = model.geometries[0] as modeling.geometries.geom3.Geom3
  expect(modeling.geometries.geom3.toPolygons(geometry)).toHaveLength(100)

  const bounds = modeling.measurements.measureBoundingBox(geometry)
  expect(bounds[0][0]).toBeCloseTo(-3.5, 5)
  expect(bounds[0][1]).toBeCloseTo(0, 5)
  expect(bounds[1][0]).toBeCloseTo(0, 5)
  expect(bounds[1][1]).toBeCloseTo(3.5, 5)
})
