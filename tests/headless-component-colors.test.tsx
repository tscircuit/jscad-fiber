import { expect, test } from "bun:test"
import modeling from "@jscad/modeling"
import type { Geom3 } from "@jscad/modeling/src/geometries/geom3"
import { executeJscadOperations } from "jscad-planner"
import { encodePNG, renderDrawCalls, type DrawCall } from "poppygl"
import "bun-match-svg"
import { renderToJscadPlan } from "../lib/headless"
import { renderToJscadModel } from "../lib/model"
import {
  potElements,
  switchElements,
} from "./fixtures/multicolor-component-models"

function drawCall(shape: Geom3): DrawCall {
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
  return {
    positions: new Float32Array(positions),
    normals: null,
    uvs: null,
    indices: null,
    model: new Float32Array(modeling.maths.mat4.create()),
    material: { baseColorFactor: [r, g, b, a], baseColorTexture: null },
  }
}

test("reported switch and potentiometer retain native colors through headless compilation", async () => {
  const panels: string[] = []
  const models = [
    {
      name: "SK-22D03-G080 switch",
      jsx: switchElements,
      roots: 11,
      height: 22,
      target: [0, -4, 0],
    },
    {
      name: "RK09D1130C2P potentiometer",
      jsx: potElements,
      roots: 10,
      height: 35,
      target: [0, 2, 10],
    },
  ]
  for (const [row, model] of models.entries()) {
    // The published planner executes individual operations. No planner API or
    // reference-extraction changes are needed to reproduce or fix this path.
    const plan = JSON.parse(JSON.stringify(renderToJscadPlan(model.jsx)))
    const planned: Geom3[] = (Array.isArray(plan) ? plan : [plan]).map(
      (operation) => executeJscadOperations(modeling as any, operation),
    )
    const native = renderToJscadModel(model.jsx, modeling).geometries as Geom3[]
    expect(native).toHaveLength(model.roots)
    expect(native.every((shape) => shape.color !== undefined)).toBe(true)

    expect(Array.isArray(plan)).toBe(true)
    expect(planned).toHaveLength(model.roots)
    expect(planned.map((shape) => shape.color)).toEqual(
      native.map((shape) => shape.color),
    )

    const y = 120 + row * 310
    panels.push(
      `<text x="450" y="${y - 14}" font-size="18">${model.name}</text>`,
    )
    for (const [column, shapes] of [planned, native].entries()) {
      const rendered = renderDrawCalls(shapes.map(drawCall), {
        width: 450,
        height: 240,
        up: "z+",
        projection: "orthographic",
        orthographicHeight: model.height,
        camPos: [30, -45, 30],
        lookAt: model.target as [number, number, number],
        ambient: 0.65,
        backgroundColor: "#dddddd",
      })
      const png = Buffer.from(await encodePNG(rendered.bitmap)).toString(
        "base64",
      )
      panels.push(
        `<image x="${column * 450}" y="${y}" width="450" height="240" href="data:image/png;base64,${png}"/>`,
      )
      panels.push(
        `<text x="${225 + column * 450}" y="${y + 267}" font-size="15">${shapes.filter((shape) => shape.color).length} / ${shapes.length} geometries retain color</text>`,
      )
    }
  }
  await expect(
    `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="740">
      <rect width="900" height="740" fill="white"/>
      <g font-family="sans-serif" text-anchor="middle" fill="#171717">
        <text x="450" y="29" font-size="22">Original component JSX through both rendering paths</text>
        <text x="225" y="64" font-size="19">ACTUAL: headless compiler → execute</text>
        <text x="675" y="64" font-size="19">EXPECTED: native model (same JSX)</text>
        ${panels.join("\n")}
        <text x="450" y="730" font-size="13">Same renderer for both columns. Published jscad-planner; no GLB conversion.</text>
      </g>
    </svg>`,
  ).toMatchSvgSnapshot(import.meta.path)
})
