import { prepareElementsForMode } from "../minimal-mode"
import { useJSCADRenderer } from "../useJSCADRenderer"
import { Primitive } from "./primitive"

export function JSCadThreeMesh({
  children,
  minimal = false,
}: {
  children: any
  minimal?: boolean
}) {
  const preparedChildren = minimal
    ? children
    : prepareElementsForMode(children, { minimal: false })
  const mesh = useJSCADRenderer(preparedChildren)

  if (!mesh) {
    return null
  }

  return <Primitive object={mesh} />
}
