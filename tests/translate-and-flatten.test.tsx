import { describe, expect, test } from "bun:test"
import { Translate } from "../lib/jscad-fns/translate"
import { flattenArray } from "../lib/utils/flattenArray"

describe("Translate", () => {
  test("preserves explicit zero coordinates in offset and center instead of falling through", () => {
    const withOffsetZero = Translate({
      offset: [0, 5, 0],
      center: [10, 20, 30],
      x: 1,
      y: 2,
      z: 3,
      children: null,
    }) as any

    expect(withOffsetZero.props.args).toEqual([0, 5, 0])

    const withCenterZero = Translate({
      center: { x: 0, y: 0, z: 4 },
      x: 7,
      y: 8,
      z: 9,
      children: null,
    }) as any

    expect(withCenterZero.props.args).toEqual([0, 0, 4])
  })
})

describe("flattenArray", () => {
  test("flattens deeply nested arrays iteratively without overflowing the call stack", () => {
    let nested: any = [42]
    for (let i = 0; i < 20_000; i++) {
      nested = [nested]
    }
    expect(flattenArray([1, nested, [2, [3]]])).toEqual([1, 42, 2, 3])
  })
})
