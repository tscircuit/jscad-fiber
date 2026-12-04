import { expect, test } from "bun:test"
import modeling from "@jscad/modeling"
import { executeJscadOperations, type JscadOperation } from "jscad-planner"
import { Cuboid, Cylinder } from "../lib/jscad-fns"
import type { JSCADModule, JSCADPrimitive } from "../lib/jscad-primitives"
import { parseDistance, renderToJscadPlan } from "../lib/headless"
import { useRenderElementsToJscadPlan } from "../lib/hooks/use-render-elements-to-jscad-plan"
import { renderToJscadModel } from "../lib/model"
import { createJSCADRenderer } from "../lib/renderer"
import { createHookTester } from "./fixtures/create-hook-tester"

const modelingKernel: JSCADModule = Object.assign({}, modeling) as never

test("parseDistance converts metric, imperial, mil, and numeric strings to mm", () => {
  expect(parseDistance(12)).toBe(12)
  expect(parseDistance("10mm")).toBeCloseTo(10, 8)
  expect(parseDistance("2.5cm")).toBeCloseTo(25, 8)
  expect(parseDistance("0.5m")).toBeCloseTo(500, 8)
  expect(parseDistance("500um")).toBeCloseTo(0.5, 8)
  expect(parseDistance("1in")).toBeCloseTo(25.4, 8)
  expect(parseDistance("100mil")).toBeCloseTo(2.54, 8)
  expect(parseDistance("1ft")).toBeCloseTo(304.8, 8)
  expect(parseDistance("7.25")).toBeCloseTo(7.25, 8)
  expect(() => parseDistance("invalid-unit")).toThrow("Invalid distance")
})

test("default non-minimal mode converts distance strings and position/rotation/color helper props", () => {
  const plan = renderToJscadPlan(
    <cuboid
      size={["1cm", "2mm", "4mm"]}
      position={["5mm", "10mm", 0]}
      rotation={[0, 0, "90deg"]}
      color="red"
    />,
  )

  const solid = executeJscadOperations(modeling as never, plan)
  expect(modeling.measurements.measureVolume(solid)).toBeCloseTo(80, 5)
  const bounds = modeling.measurements.measureBoundingBox(solid)
  expect(bounds[0][0]).toBeCloseTo(4, 5)
  expect(bounds[0][1]).toBeCloseTo(5, 5)
  expect(bounds[0][2]).toBeCloseTo(-2, 5)
  expect(bounds[1][0]).toBeCloseTo(6, 5)
  expect(bounds[1][1]).toBeCloseTo(15, 5)
  expect(bounds[1][2]).toBeCloseTo(2, 5)
})

test("default non-minimal mode supports x/y/z coordinate props and nested components", () => {
  const MountedPost = ({ postHeight }: { postHeight: string }) => (
    <Cylinder radius="2mm" height={postHeight} x="10mm" y="5mm" z="4mm" />
  )

  const model = renderToJscadModel(<MountedPost postHeight="8mm" />, modeling)
  expect(model.geometries).toHaveLength(1)
  const bounds = modeling.measurements.measureBoundingBox(
    model.geometries[0] as modeling.geometries.geom3.Geom3,
  )
  expect(bounds[0][0]).toBeCloseTo(8, 3)
  expect(bounds[1][0]).toBeCloseTo(12, 3)
  expect(bounds[0][1]).toBeCloseTo(3, 3)
  expect(bounds[1][1]).toBeCloseTo(7, 3)
  expect(bounds[0][2]).toBeCloseTo(0, 5)
  expect(bounds[1][2]).toBeCloseTo(8, 5)
})

test("minimal mode calls jscad directly without translate wrappers or withReferences", () => {
  const cuboidCalls: unknown[] = []
  let translateCallCount = 0

  const directJscad: JSCADModule = Object.assign(
    {},
    {
      primitives: {
        cuboid: (options: Record<string, unknown>) => {
          cuboidCalls.push(options)
          return { kind: "direct-cuboid", options }
        },
      },
      transforms: {
        translate: (vector: number[], shape: unknown) => {
          translateCallCount += 1
          return { kind: "translated", vector, shape }
        },
      },
    },
  ) as never

  const container: JSCADPrimitive[] = []
  createJSCADRenderer(directJscad, { minimal: true })
    .createJSCADRoot(container)
    .render(<Cuboid size={[10, 20, 30]} center={[1, 2, 3]} />)

  expect(translateCallCount).toBe(0)
  expect(cuboidCalls).toEqual([{ size: [10, 20, 30], center: [1, 2, 3] }])
  expect(container).toEqual([
    {
      kind: "direct-cuboid",
      options: { size: [10, 20, 30], center: [1, 2, 3] },
    } as never,
  ])
})

test("minimal mode evaluates native @jscad/modeling options directly and skips helper conversions", async () => {
  const minimalModel = renderToJscadModel(
    <Cuboid size={[4, 6, 8]} center={[10, 20, 30]} />,
    { jscad: modeling, minimal: true },
  )
  expect(minimalModel.geometries).toHaveLength(1)
  const minimalBounds = modeling.measurements.measureBoundingBox(
    minimalModel.geometries[0] as modeling.geometries.geom3.Geom3,
  )
  expect(minimalBounds[0] as number[]).toEqual([8, 17, 26])
  expect(minimalBounds[1] as number[]).toEqual([12, 23, 34])

  // Async reconciler in minimal mode ignores non-JSCAD `position` helper prop
  const minimalAsyncContainer: JSCADPrimitive[] = []
  await new Promise<void>((resolve) => {
    createJSCADRenderer(modelingKernel, { minimal: true })
      .createJSCADRoot(minimalAsyncContainer)
      .render(<cuboid size={[4, 4, 4]} position={[10, 0, 0]} />, resolve)
  })
  const unshiftedBounds = modeling.measurements.measureBoundingBox(
    minimalAsyncContainer[0] as modeling.geometries.geom3.Geom3,
  )
  expect(unshiftedBounds[0] as number[]).toEqual([-2, -2, -2])
  expect(unshiftedBounds[1] as number[]).toEqual([2, 2, 2])

  // Distance strings are not converted in minimal mode, so @jscad/modeling rejects them
  expect(() =>
    renderToJscadModel(<cuboid size="10mm" />, {
      jscad: modeling,
      minimal: true,
    }),
  ).toThrow()

  // Minimal plan mode emits direct primitive options without synthetic translate wrapper
  const minimalPlan = renderToJscadPlan(
    <Cuboid size={[2, 4, 6]} center={[1, 2, 3]} />,
    { minimal: true },
  )
  const expectedPlan: JscadOperation = Object.assign(
    {},
    {
      type: "cuboid",
      size: [2, 4, 6],
      center: [1, 2, 3],
    },
  ) as never
  expect(minimalPlan).toEqual(expectedPlan)
})

test("useRenderElementsToJscadPlan supports default helper mode and minimal mode", async () => {
  const mockJscad = {
    primitives: {
      cube: (options: Record<string, unknown>) => ({
        type: "cube",
        ...options,
      }),
    },
    transforms: {
      translate: (vector: number[], shape: unknown) => ({
        type: "translate",
        vector,
        shape,
      }),
    },
  }

  const defaultTester = createHookTester(useRenderElementsToJscadPlan)
  defaultTester.overrideGlobals()
  defaultTester.run(mockJscad, <cube size="10mm" position={["5mm", 0, 0]} />)
  await new Promise((resolve) => setTimeout(resolve, 0))
  const defaultRendered = defaultTester.run(
    mockJscad,
    <cube size="10mm" position={["5mm", 0, 0]} />,
  )
  expect(defaultRendered.jscadElms).toEqual([
    {
      type: "translate",
      vector: [5, 0, 0],
      shape: { type: "cube", size: 10 },
    },
  ])

  const minimalTester = createHookTester(useRenderElementsToJscadPlan)
  minimalTester.overrideGlobals()
  minimalTester.run(
    { jscad: mockJscad, minimal: true },
    <cube size={10} center={[5, 0, 0]} />,
  )
  await new Promise((resolve) => setTimeout(resolve, 0))
  const minimalRendered = minimalTester.run(
    { jscad: mockJscad, minimal: true },
    <cube size={10} center={[5, 0, 0]} />,
  )
  expect(minimalRendered.jscadElms).toEqual([
    { type: "cube", size: 10, center: [5, 0, 0] },
  ])
})
