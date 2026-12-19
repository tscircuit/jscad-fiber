import { describe, expect, test } from "bun:test"
import jscad from "@jscad/modeling"
import { convertCSGToThreeGeom } from "../lib/convert-csg-to-three-geom"

describe("convertCSGToThreeGeom", () => {
  test("does not mutate input polygon vertices and works on frozen geometries", () => {
    const cube = jscad.primitives.cuboid({ size: [2, 2, 2] })
    for (const poly of cube.polygons) {
      for (const v of poly.vertices) {
        Object.freeze(v)
      }
      Object.freeze(poly.vertices)
      Object.freeze(poly)
    }
    Object.freeze(cube.polygons)
    Object.freeze(cube)

    const geom = convertCSGToThreeGeom(cube)
    expect(geom.getAttribute("position").count).toBeGreaterThan(0)
    for (const poly of cube.polygons) {
      for (const v of poly.vertices) {
        expect("index" in v).toBe(false)
      }
    }
  })

  test("reverses triangle winding so mirrored geom3 produces outward-pointing vertex normals", () => {
    const mirrored = jscad.transforms.mirrorX(
      jscad.primitives.cuboid({ size: [2, 4, 6] }),
    )
    const geom = convertCSGToThreeGeom(mirrored)
    const pos = geom.getAttribute("position")
    const norm = geom.getAttribute("normal")
    const index = geom.getIndex()!

    // Compute signed volume from indexed triangles; must be +48 (outward CCW).
    let volume6 = 0
    for (let i = 0; i < index.count; i += 3) {
      const i0 = index.getX(i)
      const i1 = index.getX(i + 1)
      const i2 = index.getX(i + 2)
      const ax = pos.getX(i0)
      const ay = pos.getY(i0)
      const az = pos.getZ(i0)
      const bx = pos.getX(i1)
      const by = pos.getY(i1)
      const bz = pos.getZ(i1)
      const cx = pos.getX(i2)
      const cy = pos.getY(i2)
      const cz = pos.getZ(i2)
      volume6 +=
        ax * (by * cz - bz * cy) +
        ay * (bz * cx - bx * cz) +
        az * (bx * cy - by * cx)
    }
    expect(volume6 / 6).toBeCloseTo(48, 4)

    // Every vertex normal on a centered cuboid must point outward (pos · norm > 0).
    for (let i = 0; i < pos.count; i++) {
      const dot =
        pos.getX(i) * norm.getX(i) +
        pos.getY(i) * norm.getY(i) +
        pos.getZ(i) * norm.getZ(i)
      expect(dot).toBeGreaterThan(0)
    }
  })

  test("skips empty or degenerate polygons and null CSG inputs without throwing", () => {
    const csgWithDegenerates = {
      polygons: [
        { vertices: [] },
        {
          vertices: [
            [0, 0, 0],
            [1, 0, 0],
          ],
        },
        {
          vertices: [
            [0, 0, 0],
            [1, 0, 0],
            [0, 1, 0],
          ],
        },
      ],
    }

    const geom = convertCSGToThreeGeom(csgWithDegenerates)
    expect(geom.getIndex()?.count).toBe(3)
    expect(geom.getAttribute("position").count).toBe(3)

    const empty = convertCSGToThreeGeom(null)
    expect(empty.getAttribute("position")).toBeUndefined()
  })
})
