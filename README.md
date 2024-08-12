# Desktop

> The vcassist desktop app.

## Quick start

```sh
git submodule update --init --recursive
pnpm install

pnpm build
pnpm start
# or if you want to use a vite devserver
pnpm start --dev
```

## Project structure

> [!NOTE]
> You should read [this article](https://www.electronjs.org/docs/latest/tutorial/process-model) from electron documentation in order to understand some of the source code in this repository (make sure you know what a "main process" and a "renderer process" is).

- `frontend/` - a submodule for the `vc-assist/frontend` repository.
- `src/` - contains the source files for the electron runtime
   - `ipc-main.js` - the main process side of the wrapper for RPC calls around `ipc`
   - `ipc-renderer.js` - the renderer process side of the wrapper for RPC calls around `ipc`
   - `main.js` - the main process entrypoint
   - `preload.js` - the renderer process entrypoint
- `forge.config.js` - configures [electron-forge](https://www.electronforge.io/config/configuration)

## Commands

- `pnpm build` - builds the `frontend`, resulting artifacts are in `frontend/dist`.
- `pnpm start` - runs the electron app on the result of `pnpm build`
- `pnpm start --dev` - runs the electron app on a frontend hosted on `http://localhost:5173` (useful if you have a vite devserver running elsewhere)

