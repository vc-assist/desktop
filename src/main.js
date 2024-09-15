// @ts-check

const path = require("path")
const { app, BrowserWindow } = require("electron")
const { handleUnaryIpc, handleStreamIpc } = require("./ipc-main")
const { saveLocalStorageDaemon, loadLocalStorage } = require("./localstorage")

/**
  * @param {BrowserWindow} win
  */
function dev(win) {
  win.loadURL("http://localhost:5173");
  win.webContents.openDevTools()
  console.log("Loading development code...")
}

/**
  * @param {BrowserWindow} win
  */
async function prod(win) {
  console.log("Loading production code...")

  const dir = path.join(app.getAppPath(), "frontend", "dist", "index.html")
  await win.loadURL(new URL(dir, "file://").toString());

  await new Promise((r) => setTimeout(r, 500))
  await loadLocalStorage(win)
  await saveLocalStorageDaemon(win)
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1000,
    height: 600,
    webPreferences: {
      webSecurity: false,
      sandbox: false,
      preload: path.join(__dirname, 'preload.js'),
    }
  })

  const isDev = process.argv[2] === "--dev" || process.argv[2] === "-dev"

  if (isDev) {
    dev(win)
    return
  }
  prod(win)
}

app.commandLine.appendSwitch('disable-features', 'OutOfBlinkCors')

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  /**
    * @type {BrowserWindow | undefined}
    */
  let browser

  handleUnaryIpc(
    "open-webview",
    /**
      * @param {string} url
      */
    (_, url) => {
      if (!browser || browser.isDestroyed()) {
        browser = new BrowserWindow({
          autoHideMenuBar: true,
        });
      }

      const customCSP =
        "script-src 'self' 'unsafe-inline' 'unsafe-eval' *; style-src 'self' 'unsafe-inline' *;";

      const mainSession = browser.webContents.session;
      mainSession.webRequest.onHeadersReceived((details, callback) => {
        const responseHeaders = Object.assign({}, details.responseHeaders, {
          "Content-Security-Policy": customCSP,
        });
        callback({ cancel: false, responseHeaders });
      });

      return browser.loadURL(url);
    }
  )

  handleUnaryIpc(
    "close-webview",
    () => {
      if (!browser || browser.isDestroyed()) {
        return
      }
      browser.close()
    }
  )

  handleStreamIpc(
    "on-webview-navigate",
    (_, callback) => {
      if (!browser || browser.isDestroyed()) {
        return
      }
      const win = browser

      /**
        * @param details {Electron.Event<Electron.WebContentsWillNavigateEventParams>}
        */
      const listener = (details) => {
        callback(details.url)
      };

      win.webContents.addListener("will-navigate", listener);
      return () => {
        win.webContents.removeListener("will-navigate", listener);
      }
    },
  )

  handleStreamIpc(
    "on-webview-closed",
    (_, callback) => {
      if (!browser || browser.isDestroyed()) {
        return
      }

      const win = browser
      win.addListener("closed", () => callback(undefined))
      return () => {
        win.removeListener("closed", () => callback(undefined));
      };
    }
  )

  createWindow()

  app.on("activate", function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on("window-all-closed", function () {
  if (process.platform !== "darwin") {
    app.quit()
  }
})

