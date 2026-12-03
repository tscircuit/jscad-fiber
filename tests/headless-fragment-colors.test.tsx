import { expect, test } from "bun:test"
import modeling from "@jscad/modeling"
import type { Geom3 } from "@jscad/modeling/src/geometries/geom3"
import { executeJscadOperations } from "jscad-planner"
import { encodePNG, renderDrawCalls, type DrawCall } from "poppygl"
import "bun-match-svg"
import { jscad, renderToJscadPlan } from "../lib/headless"
import { renderToJscadModel } from "../lib/model"

const parts = (
  <>
    <jscad.colorize color="red">
      <jscad.cuboid size={[2, 2, 2]} center={[-1.5, 0, 0]} />
    </jscad.colorize>
    <jscad.colorize color="blue">
      <jscad.cuboid size={[2, 2, 2]} center={[1.5, 0, 0]} />
    </jscad.colorize>
  </>
)

test("nested fragments and transforms retain independent, overlapping parts", () => {
  const overlapping = (
    <jscad.translate x={3}>
      <>{[<jscad.cube key="a" size={2} color="red" />, null]}</>
      <jscad.cube size={2} center={[1, 0, 0]} color="blue" />
    </jscad.translate>
  )
  const plan = renderToJscadPlan(overlapping)
  if (!Array.isArray(plan)) throw new Error("Expected independent roots")
  const shapes = plan.map((root) =>
    executeJscadOperations(modeling as any, root),
  )
  const native = renderToJscadModel(overlapping, modeling).geometries
  expect(shapes).toHaveLength(2)
  expect(shapes).toEqual(native)
  const combined = renderToJscadPlan(<jscad.union>{overlapping}</jscad.union>)
  if (Array.isArray(combined)) throw new Error("Expected an explicit union")
  expect(combined.type).toBe("union")
  expect(
    modeling.measurements.measureVolume(
      executeJscadOperations(modeling as any, combined),
    ),
  ).toBeCloseTo(12)
})

function drawCall(shape: Geom3, offset: number): DrawCall {
  const [r = 1, g = 1, b = 1, a = 1] = shape.color ?? []
  const positions: number[] = []
  for (const polygon of modeling.geometries.geom3.toPolygons(shape)) {
    for (let i = 1; i < polygon.vertices.length - 1; i++) {
      positions.push(
        ...polygon.vertices[0],
        ...polygon.vertices[i],
        ...polygon.vertices[i + 1],
      )
    }
  }
  const matrix = modeling.maths.mat4.fromTranslation(
    modeling.maths.mat4.create(),
    [offset, 0, 0],
  )
  return {
    positions: new Float32Array(positions),
    normals: null,
    uvs: null,
    indices: null,
    model: new Float32Array(matrix),
    material: {
      baseColorFactor: [r, g, b, a],
      baseColorTexture: null,
    },
  }
}

test("headless fragment colors compared with native rendering", async () => {
  const plan = JSON.parse(JSON.stringify(renderToJscadPlan(parts)))
  const planned: Geom3[] = (Array.isArray(plan) ? plan : [plan]).map(
    (operation) => executeJscadOperations(modeling as any, operation),
  )
  const native = renderToJscadModel(parts, modeling).geometries as Geom3[]
  expect(native.map((shape) => shape.color)).toEqual([
    [1, 0, 0, 1],
    [0, 0, 1, 1],
  ])
  expect(planned).toHaveLength(2)
  expect(planned.map((shape) => shape.color)).toEqual(
    native.map((shape) => shape.color),
  )
  for (const shape of planned)
    expect(modeling.measurements.measureVolume(shape)).toBeCloseTo(8)

  const rendered = renderDrawCalls(
    [
      ...planned.map((shape) => drawCall(shape, -4)),
      ...native.map((shape) => drawCall(shape, 4)),
    ],
    {
      width: 640,
      height: 280,
      up: "z+",
      projection: "orthographic",
      orthographicHeight: 7,
      camPos: [0, -18, 15],
      lookAt: [0, 0, 0],
      ambient: 0.7,
      backgroundColor: "#dddddd",
    },
  )
  // Left: serialized headless plan. Right: the same JSX through the native kernel.
  const png = Buffer.from(await encodePNG(rendered.bitmap)).toString("base64")
  await expect(
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="310"><rect width="640" height="310" fill="#ddd"/><image width="640" height="280" href="data:image/png;base64,${png}"/><g font-family="sans-serif" font-size="16" text-anchor="middle"><text x="160" y="300">Headless plan</text><text x="480" y="300">Native geometry (same JSX)</text></g></svg>`,
  ).toMatchSvgSnapshot(import.meta.path)
})
