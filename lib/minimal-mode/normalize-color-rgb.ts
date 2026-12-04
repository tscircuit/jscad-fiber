import Color from "color"

export function normalizeColorRgb(
  colorInput: string | number[],
): [number, number, number] {
  if (Array.isArray(colorInput)) {
    return [
      Number(colorInput[0] ?? 0),
      Number(colorInput[1] ?? 0),
      Number(colorInput[2] ?? 0),
    ]
  }
  const rgbChannels = Color(colorInput)
    .rgb()
    .array()
    .map((channel) => channel / 255)
  return [rgbChannels[0] ?? 0, rgbChannels[1] ?? 0, rgbChannels[2] ?? 0]
}
