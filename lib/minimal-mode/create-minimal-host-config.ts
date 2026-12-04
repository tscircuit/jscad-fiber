import type { createHostConfig } from "../create-host-config"
import type { JSCADPrimitive } from "../jscad-primitives"
import { evaluateMinimalInstance } from "./evaluate-minimal-instance"
import type { MinimalKernel } from "./mode-constants"

type BaseHostConfig = ReturnType<typeof createHostConfig>

export function createMinimalHostConfig(
  baseHostConfig: BaseHostConfig,
  kernel: MinimalKernel,
): BaseHostConfig {
  return {
    ...baseHostConfig,
    createInstance: (...instanceArgs) =>
      evaluateMinimalInstance(
        {
          elementType: instanceArgs[0],
          rawProps: (instanceArgs[1] ?? {}) as Record<string, unknown>,
        },
        kernel,
      ) as JSCADPrimitive,
    commitUpdate: (...updateArgs) => {
      const instance = updateArgs[0]
      const nextInstance = evaluateMinimalInstance(
        {
          elementType: updateArgs[1],
          rawProps: (updateArgs[3] ?? {}) as Record<string, unknown>,
        },
        kernel,
      ) as JSCADPrimitive

      if (Array.isArray(instance)) {
        instance.splice(
          0,
          instance.length,
          ...(Array.isArray(nextInstance) ? nextInstance : [nextInstance]),
        )
        return
      }

      for (const propName in instance as Record<string, unknown>) {
        delete (instance as Record<string, unknown>)[propName]
      }
      Object.assign(instance as object, nextInstance)
    },
  }
}
