import { expect, test } from "bun:test"
import { fileURLToPath } from "node:url"
import modeling from "@jscad/modeling"
import { executeJscadOperations } from "jscad-planner"
import { jscad, renderToJscadPlan } from "../lib/headless"
import { Cube, Text, Union } from "../lib/index"
import { Text as ModelText, renderToJscadModel } from "../lib/model"

test("Text compiles to an executable 3D JSCAD plan via text prop and children", () => {
  const fromProp = renderToJscadPlan(<Text text="HI" />)
  const fromChild = renderToJscadPlan(<Text>HI</Text>)

  expect(JSON.parse(JSON.stringify(fromProp))).toEqual(
    JSON.parse(JSON.stringify(fromChild)),
  )

  const solid = executeJscadOperations(modeling as any, fromProp)
  const volume = modeling.measurements.measureVolume(solid)
  const bounds = modeling.measurements.measureBoundingBox(solid)

  expect(volume).toBeGreaterThan(0)
  expect(bounds[0][2]).toBeCloseTo(0, 6)
  expect(bounds[1][2]).toBeCloseTo(2, 6)
})

test("jscad.text renders via renderToJscadModel with size, height, and offset/center", () => {
  const model = renderToJscadModel(
    <jscad.text text="PCB" size={8} height={3} center={[5, 10, 0]} />,
    modeling,
  )

  expect(model.geometries).toHaveLength(1)
  const solid = model.geometries[0]
  const bounds = modeling.measurements.measureBoundingBox(solid)

  expect(modeling.measurements.measureVolume(solid)).toBeGreaterThan(0)
  expect(bounds[0][0]).toBeGreaterThan(4.5)
  expect(bounds[0][1]).toBeGreaterThan(9.5)
  expect(bounds[0][2]).toBeCloseTo(0, 6)
  expect(bounds[1][2]).toBeCloseTo(3, 6)
})

test("Text supports multi-line layout and horizontal alignment", () => {
  const singleLine = renderToJscadModel(
    <ModelText text="AB" size={10} />,
    modeling,
  )
  const multiLine = renderToJscadModel(
    <ModelText text={"AB\nCD"} size={10} lineSpacing={1.5} />,
    modeling,
  )
  const centered = renderToJscadModel(
    <ModelText text="HI" size={10} align="center" />,
    modeling,
  )
  const rightAligned = renderToJscadModel(
    <ModelText text="HI" size={10} align="right" />,
    modeling,
  )

  const singleBounds = modeling.measurements.measureBoundingBox(
    singleLine.geometries[0],
  )
  const multiBounds = modeling.measurements.measureBoundingBox(
    multiLine.geometries[0],
  )
  const centerBounds = modeling.measurements.measureBoundingBox(
    centered.geometries[0],
  )
  const rightBounds = modeling.measurements.measureBoundingBox(
    rightAligned.geometries[0],
  )

  const singleSpanY = singleBounds[1][1] - singleBounds[0][1]
  const multiSpanY = multiBounds[1][1] - multiBounds[0][1]
  expect(multiSpanY).toBeGreaterThan(singleSpanY * 1.5)

  const centerMidX = (centerBounds[0][0] + centerBounds[1][0]) / 2
  expect(Math.abs(centerMidX)).toBeLessThan(1.5)
  expect(rightBounds[1][0]).toBeLessThanOrEqual(0.5)
})

test("Text preserves color, supports 2D height=0, and handles whitespace safely", () => {
  const coloredPlan = renderToJscadPlan(<Text text="OK" color="red" />)
  expect(JSON.stringify(coloredPlan)).toContain("colorize")

  const coloredModel = renderToJscadModel(
    <ModelText text="OK" color="red" strokeWidth={1.5} letterSpacing={0.5} />,
    modeling,
  )
  expect(coloredModel.geometries).toHaveLength(1)
  expect(
    modeling.measurements.measureVolume(coloredModel.geometries[0]),
  ).toBeGreaterThan(0)

  const flat2d = renderToJscadModel(<ModelText text="A" height={0} />, modeling)
  expect(flat2d.geometries).toHaveLength(1)

  const emptyModel = renderToJscadModel(<ModelText text="   " />, modeling)
  expect(emptyModel.geometries).toEqual([])

  const composedPlan = renderToJscadPlan(
    <Union>
      <Cube size={2} />
      <Text text="   " />
    </Union>,
  )
  expect(composedPlan.type).toBe("cube")
})

test("Text does not pull runtime modeling or Three dependencies into model/headless bundles", async () => {
  const modelBundle = await Bun.build({
    entrypoints: [fileURLToPath(new URL("../lib/model.ts", import.meta.url))],
    target: "browser",
    packages: "external",
  })
  const headlessBundle = await Bun.build({
    entrypoints: [
      fileURLToPath(new URL("../lib/headless.ts", import.meta.url)),
    ],
    target: "browser",
    packages: "external",
  })
  expect(modelBundle.success).toBe(true)
  expect(headlessBundle.success).toBe(true)

  for (const b of [modelBundle, headlessBundle]) {
    const code = await b.outputs[0].text()
    expect(code).not.toMatch(
      /from ["'](?:three|@jscad\/modeling|react-reconciler)["']/,
    )
    expect(code).not.toContain("document.createElement")
  }
})
