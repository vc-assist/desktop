// @ts-check

const { contextBridge, shell } = require('electron')
const { unaryIpcCall, streamIpcCall } = require("./ipc-renderer")

/**
  * @type {import("../frontend/lib/native").NativeAPI}
  */
const api = {
  /**
    * @param url {string}
    * @returns {Promise<void>}
    */
  launchUrl: (url) => {
    shell.openExternal(url);
    return Promise.resolve()
  },

  /**
    * @returns {Promise<string>}
    */
  userAgent: () => {
    return Promise.resolve("")
  },

  /**
    * @param url {string}
    * @returns {Promise<void>}
    */
  openWebview: async (url) => {
    await unaryIpcCall("open-webview", url)
  },

  /**
    * @returns {Promise<void>}
    */
  closeWebview: async () => {
    await unaryIpcCall("close-webview")
  },

  /**
    * @param fn {(url: string) => void}
    * @returns {Promise<() => Promise<void>>}
    */
  onWebviewNavigate: (fn) => {
    return streamIpcCall(
      "on-webview-navigate",
      (e) => {
        if (typeof e !== "string") {
          throw new Error("event is not string")
        }
        fn(e)
      }
    )
  },

  /**
    * @param fn {() => void}
    * @returns {Promise<() => Promise<void>>}
    */
  onWebviewClosed: async (fn) => {
    return streamIpcCall("on-webview-closed", fn)
  },

  /**
    * @param fn {(safeArea: import("../frontend/ui/foundation").SafeArea) => void}
    * @returns {Promise<() => Promise<void>>}
    */
  onSafeAreaChange: async (fn) => {
    fn({
      top: 0,
      bottom: 0,
      left: 0,
      right: 0,
    })
    return Promise.resolve(() => Promise.resolve())
  }
}

contextBridge.exposeInMainWorld("nativeAPI", api)
