import { withReferences } from "@tscircuit/jscad"
import type * as Modeling from "@jscad/modeling"
import ReactReconciler from "react-reconciler"
import { createHostConfig } from "./create-host-config"
import type { JSCADModule, JSCADPrimitive } from "./jscad-primitives"
import {
  convertDistanceProps,
  createMinimalHostConfig,
  evaluateMinimalChildren,
  prepareElementsForMode,
  type JscadModeOptions,
} from "./minimal-mode"
import React from "react"

export {
  parseDistance,
  type DistanceInput,
  type Point3Input,
} from "./utils/parse-distance"
export {
  convertDistanceProps,
  prepareElementsForMode,
  type JscadModeOptions,
} from "./minimal-mode"

// Create a function that returns the reconciler and root creation function
export function createJSCADRenderer(
  jscad: JSCADModule,
  options: JscadModeOptions = {},
) {
  const native: Partial<typeof Modeling> = Object.assign({}, jscad) as never
  if (!options.minimal && typeof native.geometries?.geom3?.isA === "function")
    jscad = {
      ...jscad,
      booleans: withReferences(native as typeof Modeling).booleans,
    }
  const baseHostConfig = createHostConfig(jscad)
  const hostConfig = options.minimal
    ? createMinimalHostConfig(baseHostConfig, jscad)
    : baseHostConfig

  // Synchronous renderer that directly processes React elements
  function renderElementSync(
    element: React.ReactElement | null,
    container: JSCADPrimitive[],
  ) {
    const createInstanceFromHostConfig = hostConfig.createInstance

    function processElement(
      elem: React.ReactElement | React.ReactElement[] | null,
    ): JSCADPrimitive | JSCADPrimitive[] {
      if (elem == null || typeof elem === "boolean") return []

      // Handle arrays of elements
      if (Array.isArray(elem)) {
        return elem.flatMap((child) => processElement(child))
      }

      if (!React.isValidElement(elem)) return []

      const { type, props } = elem

      // Handle React Fragment
      if (
        type === React.Fragment ||
        (typeof type === "symbol" && String(type).includes("react.fragment"))
      ) {
        // For fragments, just process the children directly
        if (props && typeof props === "object" && "children" in props) {
          return processElement((props as any).children)
        }
        return []
      }

      // Handle function components by calling them first
      if (typeof type === "function") {
        try {
          // Temporarily suppress console.error for hook-related errors
          const originalError = console.error
          console.error = (...args: any[]) => {
            const message = args.join(" ")
            if (!message.includes("Invalid hook call")) {
              originalError(...args)
            }
          }

          try {
            // @ts-ignore
            const result = type(props)
            console.error = originalError
            return processElement(result)
          } finally {
            console.error = originalError
          }
        } catch (error) {
          // If the function component fails (e.g., uses hooks in sync mode),
          // try to extract and process its children instead
          if (props && typeof props === "object" && "children" in props) {
            return processElement((props as any).children)
          }
          // Don't re-throw hook errors since we handle them gracefully
          if (
            error instanceof Error &&
            error.message.includes("Invalid hook call")
          ) {
            return []
          }
          throw error
        }
      }

      // Create instance using the same logic as the host config
      const instance = createInstanceFromHostConfig(
        type as string,
        props,
        container,
        jscad, // hostContext
        null, // internalInstanceHandle
      )

      return instance
    }

    try {
      const result = processElement(element)
      if (Array.isArray(result)) {
        if (result.length > 0) container.push(...result)
      } else if (result) {
        container.push(result)
      }
    } catch (error) {
      console.error("Sync render error:", error)
      throw error
    }
  }

  function createJSCADRoot(
    container: JSCADPrimitive[],
    onError?: (error: Error) => void,
  ) {
    const reconciler = ReactReconciler(hostConfig)
    const reconcilerContainer: JSCADPrimitive[] = []
    const root = reconciler.createContainer(
      reconcilerContainer,
      0,
      null,
      false,
      null,
      "",
      (error) => {
        console.error(error)
        if (onError) onError(error)
      },
      null,
    )
    return {
      render(element: React.ReactElement, callback?: () => void) {
        const prepared = prepareElementsForMode(
          element,
          options,
        ) as React.ReactElement | null
        if (callback) {
          // Async mode - use React reconciler
          reconciler.updateContainer(prepared, root, null, () => {
            container.splice(
              0,
              container.length,
              ...reconcilerContainer.flat(Infinity),
            )
            callback()
          })
        } else {
          // Sync mode - use synchronous renderer
          try {
            if (options.minimal) {
              const evaluated = evaluateMinimalChildren(element, jscad).filter(
                Boolean,
              ) as JSCADPrimitive[]
              if (evaluated.length > 0) container.push(...evaluated)
            } else {
              renderElementSync(prepared, container)
            }
          } catch (error) {
            if (onError) onError(error as Error)
            else throw error
          }
        }
      },
    }
  }

  return { createJSCADRoot }
}
