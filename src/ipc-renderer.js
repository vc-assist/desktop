// @ts-check

const { ipcRenderer } = require("electron")

/**
  * Does a unary ipc call.
  *
  * @param {string} name
  * @param {unknown[]} args
  * @returns {Promise<unknown>}
  */
function unaryIpcCall(name, ...args) {
  return new Promise((res, rej) => {
    ipcRenderer.send(name, ...args)

    ipcRenderer.once(name, (_, out) => {
      if (out instanceof Error) {
        rej(out)
        return
      }
      res(out)
    })
  })
}

/**
  * Does a stream ipc call.
  *
  * @param {string} name
  * @param {(event: unknown) => void} callback
  * @param {unknown[]} args
  *
  * @returns {Promise<() => Promise<void>>}
  */
function streamIpcCall(name, callback, ...args) {
  return new Promise((res, rej) => {
    const id = crypto.randomUUID()

    ipcRenderer.send(name, id, ...args)
    ipcRenderer.once(name, (_, err) => {
      if (err instanceof Error) {
        rej(err)
        return
      }

      const listener = (_, res) => { callback(res) }
      ipcRenderer.on(`${name}-event`, listener)
      res(() => {
        return new Promise((res) => {
          ipcRenderer.off(`${name}-event`, listener)
          ipcRenderer.send(`${name}-off`, id)
          ipcRenderer.once(`${name}-off`, (_, err) => {
            if (err instanceof Error) {
              rej(err)
              return
            }
            res()
          })
        })
      })
    })
  })
}

module.exports = {
  unaryIpcCall,
  streamIpcCall,
}
