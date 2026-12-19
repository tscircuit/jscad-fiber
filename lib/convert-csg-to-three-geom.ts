// @ts-nocheck
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Matrix4,
  Vector2,
  Vector3,
} from "three"

export function convertCSGToThreeGeom(csg): BufferGeometry {
  if (csg?.polygons) {
    // 3D shape
    const vertices = []
    const indices = []
    const colors = []
    let idx = 0

    let transforms: Matrix4 | undefined
    let flipWinding = false
    if (csg.transforms) {
      transforms = new Matrix4()
      transforms.set(...csg.transforms).transpose()
      flipWinding = transforms.determinant() < 0
    }

    for (const polygon of csg.polygons) {
      if (!polygon?.vertices || polygon.vertices.length < 3) continue
      const first = idx
      for (const vertex of polygon.vertices) {
        vertices.push(vertex[0], vertex[1], vertex[2])
        // Add color for each vertex
        if (csg.color && csg.color.length >= 3) {
          colors.push(csg.color[0], csg.color[1], csg.color[2])
        } else {
          colors.push(1, 1, 1) // Default to white if no color
        }
        idx++
      }
      for (let i = 2; i < polygon.vertices.length; i++) {
        const second = first + i - 1
        const third = first + i
        if (flipWinding) {
          indices.push(first, third, second)
        } else {
          indices.push(first, second, third)
        }
      }
    }

    const geo = new BufferGeometry()
    geo.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(vertices), 3),
    )
    geo.setIndex(indices)

    // Add color attribute
    if (colors.length > 0) {
      geo.setAttribute(
        "color",
        new BufferAttribute(new Float32Array(colors), 3),
      )
    }

    if (transforms) {
      geo.applyMatrix4(transforms)
    }
    geo.computeVertexNormals()

    return geo
  }
  if (csg?.sides) {
    // 2D shape
    const vertices = []
    const colors = []

    for (const side of csg.sides) {
      if (!side?.[0]) continue
      vertices.push(side[0][0], side[0][1], 0) // Add z-coordinate as 0
      // Add color for each vertex
      if (csg.color && csg.color.length >= 3) {
        colors.push(csg.color[0], csg.color[1], csg.color[2])
      } else {
        colors.push(1, 1, 1) // Default to white if no color
      }
    }

    const geo = new BufferGeometry()
    geo.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(vertices), 3),
    )

    // Add color attribute
    if (colors.length > 0) {
      geo.setAttribute(
        "color",
        new BufferAttribute(new Float32Array(colors), 3),
      )
    }

    if (csg.transforms) {
      const transforms = new Matrix4()
      transforms.set(...csg.transforms).transpose()
      geo.applyMatrix4(transforms)
    }

    return geo
  }
  console.error("Invalid CSG object: neither polygons nor sides found")
  return new BufferGeometry()
}

export default convertCSGToThreeGeom
