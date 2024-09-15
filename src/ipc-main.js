// @ts-check

const { ipcMain } = require("electron")

/**
  * @param {unknown} err
  * @returns {Error}
  */
function narrowError(err) {
  if (err instanceof Error) {
    return err
  }
  return new Error(String(err))
}

/**
  * Handles a unary ipc call.
  *
  * @param {string} name
  * @param {(e: Electron.IpcMainInvokeEvent, ...args: any[]) => unknown} fn
  */
function handleUnaryIpc(name, fn) {
  ipcMain.on(name, async (ev, ...args) => {
    console.log("[UNARY] Request", name)

    try {
      const res = await fn(ev, ...args)

      console.log("[UNARY] Response", name, res)
      ev.reply(name, res)
    } catch (err) {
      const error = narrowError(err)

      console.error("[UNARY] Error", name, error)
      ev.reply(name, error)
    }
  })
}

/**
  * Handles a stream ipc call.
  *
  * @param {string} name
  * @param {(
  *   e: Electron.IpcMainInvokeEvent,
  *   callback: (event: unknown) => void,
  *   ...args: unknown[]
  * ) => PromiseLike<(() => void) | void> | (() => void) | void} fn
  */
function handleStreamIpc(name, fn) {
  ipcMain.on(name, async (ev, id, ...args) => {
    console.log("[STREAM] Subscribe Start", name)

    try {
      const cleanup = await fn(ev, (res) => {
        console.log("[STREAM] Event", name, res, typeof res)
        ev.reply(`${name}-event`, res)
      }, ...args)

      ipcMain.on(`${name}-off`, async (offEv, targetId) => {
        if (targetId !== id) {
          return
        }
        console.log("[STREAM] Unsubscribe Start", name)

        try {
          if (typeof cleanup === "function") {
            await cleanup()
          }

          offEv.reply(`${name}-off`)
          console.log("[STREAM] Unsubscribe Done", name)
        } catch (err) {
          const error = narrowError(err)

          offEv.reply(`${name}-off`, error)
          console.error("[STREAM] Unsubscribe Error", name, error)
        }
      })

      ev.reply(name)
      console.log("[STREAM] Subscribe Done", name)
    } catch (err) {
      const error = narrowError(err)

      console.error("[STREAM] Subscribe Error", name, err)
      ev.reply(name, error)
    }
  })
}

module.exports = {
  handleUnaryIpc,
  handleStreamIpc,
}
