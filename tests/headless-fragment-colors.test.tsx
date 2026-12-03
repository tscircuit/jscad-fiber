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

test("repro: headless compilation loses fragment colors preserved by native rendering", async () => {
  const plan = JSON.parse(JSON.stringify(renderToJscadPlan(parts)))
  const planned: Geom3[] = (Array.isArray(plan) ? plan : [plan]).map(
    (operation) => executeJscadOperations(modeling as any, operation),
  )
  const native = renderToJscadModel(parts, modeling).geometries as Geom3[]
  expect(native.map((shape) => shape.color)).toEqual([
    [1, 0, 0, 1],
    [0, 0, 1, 1],
  ])
  // This test records the current bug, not the desired behavior. The same JSX
  // above renders two colored geometries natively, but the compiler inserts an
  // unrequested union. Inspect the plan and geometry before any rasterization.
  expect(plan.type).toBe("union")
  expect(plan.shapes).toHaveLength(2)
  expect(planned).toHaveLength(1)
  expect(planned[0].color).toBeUndefined()
  expect(modeling.measurements.measureVolume(planned[0])).toBeCloseTo(16)

  const rendered = renderDrawCalls(
    [
      ...planned.map((shape) => drawCall(shape, -4)),
      ...native.map((shape) => drawCall(shape, 4)),
    ],
    {
      width: 900,
      height: 300,
      up: "z+",
      projection: "orthographic",
      orthographicHeight: 7,
      camPos: [0, -18, 15],
      lookAt: [0, 0, 0],
      ambient: 0.7,
      backgroundColor: "#dddddd",
    },
  )
  const png = Buffer.from(await encodePNG(rendered.bitmap)).toString("base64")
  const summary = planned
    .map((shape) => (shape.color ? "colored" : "uncolored"))
    .join(" + ")
  await expect(
    `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="480">
      <rect width="900" height="480" fill="#fff"/>
      <g font-family="sans-serif" fill="#171717" text-anchor="middle">
        <text x="450" y="30" font-size="22" font-weight="bold">Same JSX fragment: one red cube + one blue cube</text>
        <text x="225" y="70" font-size="20" font-weight="bold">ACTUAL: headless compiler</text>
        <text x="675" y="70" font-size="20" font-weight="bold">EXPECTED: native model</text>
        <text x="225" y="96" font-size="14">renderToJscadPlan → executeJscadOperations</text>
        <text x="675" y="96" font-size="14">renderToJscadModel (same input)</text>
      </g>
      <image y="115" width="900" height="300" href="data:image/png;base64,${png}"/>
      <line x1="450" y1="115" x2="450" y2="415" stroke="#aaa"/>
      <g font-family="sans-serif" font-size="18" fill="#171717" text-anchor="middle">
        <text x="225" y="446">${planned.length} geometry: ${summary}</text>
        <text x="675" y="446">2 geometries: red + blue</text>
        <text x="450" y="472" font-size="13">White means no geometry color was retained. No viewer or GLB conversion is involved.</text>
      </g>
    </svg>`,
  ).toMatchSvgSnapshot(import.meta.path)
})
