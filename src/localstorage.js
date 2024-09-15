// @ts-check

const path = require("path")
const fs = require("fs/promises")
const { app } = require("electron")

function getTokenFilepath() {
  return path.join(app.getPath("sessionData"), "vcassist_localstorage")
}

/**
 * @param {import("electron").BrowserWindow} win
 */
module.exports.loadLocalStorage = async function loadLocalStorage(win) {
  const tokenFile = getTokenFilepath()

  try {
    const data = await fs.readFile(tokenFile, "utf8")
    const localStorage = JSON.parse(data)
    console.log("loading localStorage", localStorage)

    await Promise.all(Object.entries(localStorage).map(([key, value]) => {
      return win.webContents.executeJavaScript(
        `localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(value)})`
      )
    }))
  } catch { }
}

/**
 * @param {import("electron").BrowserWindow} win
 */
module.exports.saveLocalStorageDaemon = async function saveLocalStorage(win) {
  const tokenFile = getTokenFilepath()

  const localStorage = {}
  const load = async () => {
    let changed = false
    /**
     * @type {string[]}
     */
    const keys = await win.webContents.executeJavaScript(
      `Object.keys(localStorage)`
    )
    await Promise.all(keys.map(async (k) => {
      const value = await win.webContents.executeJavaScript(
        `localStorage.getItem(${JSON.stringify(k)})`
      )
      if (localStorage[k] === undefined || localStorage[k] !== value) {
        changed = true
      }
      localStorage[k] = value
    }))
    if (changed) {
      console.log("write localstorage changes")
      await fs.writeFile(tokenFile, JSON.stringify(localStorage))
    }
  }

  while (true) {
    await new Promise(r => setTimeout(r, 1000))
    await load()
  }
}
