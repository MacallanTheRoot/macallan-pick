# 3D coin toolchain

Verified on Kali Linux x86-64 on 7 December 2026, from development baseline `7fc8786`. The worktree used Node 24.18.0, npm 11.16.0, Python 3.14.8 and the existing uv and uvx 0.12.1. React and React DOM remain on 19.3.1. The web app pins Three.js and its TypeScript declarations at 0.187.0 and React Three Fiber at 9.8.2. The flip uses an elapsed-time trajectory and quaternion pose in Fiber's demand loop. It needs no GSAP, Drei, WebGPU or physics package.

## Blender and MCP

- Installed Blender **4.5.17 LTS** from Blender's Linux x64 archive into the user's local tools directory. The publisher SHA-256 was verified as `b7d09d1aa7c346fed1e56390e815dbf1589d47324734fbad9e2007fe75ca0b8d`. The OS Python and package protections were preserved. [Blender LTS files](https://download.blender.org/release/Blender4.5/)
- Reviewed upstream `69efd711b98d028424098e6deeb77f0327e2dcd6` and compared the published **mcp-for-blender 2.5.0** wheel's MCP server, installer, telemetry and bundled addon files with that revision. The wheel SHA-256 matched PyPI. The package installed the corresponding addon using `uvx mcp-for-blender@2.5.0 install-addon`. [Upstream instructions and source](https://github.com/ahujasid/mcp-for-blender/tree/69efd711b98d028424098e6deeb77f0327e2dcd6) · [Pinned package](https://pypi.org/project/mcp-for-blender/2.5.0/)
- Registered the global Codex stdio server as `blender`, using the full path to uvx, the pinned package, explicit loopback and disabled MCP telemetry. Blender ran a factory-startup modeling scene on a separate X display. The listener was checked at `127.0.0.1:9876`. Remote binding and external asset services were unused. Configuration and logs stay outside tracked source.
- A local MCP stdio client successfully called `get_scene_info` and `execute_blender_code`. It inspected the factory scene, created and rendered a temporary torus, then inspected that mesh. The client subsequently called the reviewed local modeling script in Blender for each of the four designs and inspected the closed body mesh, materials, size and topology. Studio previews ran through Blender background rendering using the editable files. Local evidence lives in `artifacts/coin-3d/mcp/` and `artifacts/coin-3d/blender/`.

A Codex session that started before registration can reload its tool list by exiting the client and running:

```sh
cd ~/Downloads/projects/macallan-pick
codex resume --last
```

The Blender addon listener must be running when a new client connects. The configured entry is equivalent to:

```sh
codex mcp add blender --env BLENDER_HOST=127.0.0.1 --env BLENDER_MCP_DISABLE_TELEMETRY=1 -- \
  "$HOME/.local/bin/uvx" mcp-for-blender@2.5.0
```

## Skills and references used

Reviewed and installed eight individual Codex skills from `cesartevisual/threejs-skills` revision `84f9bcb4bea1f7a28d57fe7f0af78f7f9c3dc467`. The selected skills were `threejs-r3f`, `threejs-geometry`, `threejs-materials`, `threejs-lighting`, `threejs-assets`, `threejs-performance`, `threejs-animation` and `threejs-debugging`. They informed demand rendering, paired UVs and normals, light and material setup, one-model loading and explicit cleanup. [Pinned Three.js skills](https://github.com/cesartevisual/threejs-skills/tree/84f9bcb4bea1f7a28d57fe7f0af78f7f9c3dc467)

The existing `gsap-core`, `gsap-timeline`, `gsap-react` and `gsap-performance` skills matched official revision `aed9cfd3277740755f6bfc1155c7aa645403b760`. Used their timeline and lifecycle guidance with an equivalent local trajectory. Unslop guided the baseline critique, studio focal point, restrained accents and control hierarchy. [Official GSAP skills](https://github.com/greensock/gsap-skills/tree/aed9cfd3277740755f6bfc1155c7aa645403b760) · [Unslop](https://heydamir.design/unslop)

The installed Playwright MCP opened the production workspace and inspected the baseline. The repository's Playwright automation and focused browser scripts captured both browser engines. Context7 supplied the Blender Python API, Three.js and Fiber documentation before implementation. `codex mcp list`, `npx skills list -g`, `command -v blender` and `command -v uvx` were used to check local installation.

## Coin polish and fairness audit

Reused Blender 4.5.17 LTS, the loopback Blender MCP 2.5.0 session and the installed skills. Successful MCP calls inspected the scene and executed the checked-in mesh generator inside Blender for all four editable models. Blender background jobs rendered 20 studio views from those saved scenes. The Three.js material, lighting, React Three Fiber and animation skills and the GSAP timeline skill informed the studio lighting, demand rendering and elapsed-time trajectory. Context7 covered the Three.js quaternion and camera-facing normal operations, PMREM and React Three Fiber's frame scheduling. Unslop guided the layout and material review using the actual rendered coins and browser captures.

Playwright MCP exercised the previous and revised production builds with 30-toss sessions for each standalone utility. Focused browser automation recorded native draws, actual camera-facing orientation and resource counts in the revised build. Headed Firefox used an isolated X display for visual/WebGL QA and animation frame capture. Chromium used SwiftShader for reproducible software rendering. Local evidence is under `artifacts/coin-polish/`. The Khronos glTF Validator reports for this sprint are under `artifacts/coin-polish/glb-validation/`. The project validator checks the exported tangents on normal-mapped primitives in addition to face metadata and the delivery budget.
