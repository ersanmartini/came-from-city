# 🌻 Petalbrook 3D — Village Days

A **from-scratch 3D third-person** cozy village game that runs in any mobile browser — no libraries, no build step, fully offline. The 2D pixel-art version is preserved in `classic-2d/`.

## Play
Open `index.html` in a browser. **Move**: joystick or WASD/arrows (movement is camera-relative). **Orbit camera**: drag on the screen. **A / E / Space**: talk & interact. **B / F**: use tool. **Q**: change tool. **I**: backpack, **C**: crafting, **Esc**: menu. On desktop a mouse drag also orbits the camera.

## The 3D engine (hand-written, zero dependencies)
- `js/engine3d.js`: mat4/vec3 math, perspective + lookAt cameras, near-plane clipping, and a **software z-buffered triangle rasterizer** rendering into a 480×270 framebuffer (upscaled by CSS), with Lambert sun lighting, distance fog, gradient sky, sun/moon disc and stars
- `js/world3d.js`: low-poly village built from boxes/prisms/cones — terrain, paths, pond, houses with glowing windows at night, trees, fountain, farm; articulated box characters with walk animation; full day-cycle environment (dawn / day / golden hour / dusk / night)
- Third-person orbit camera with pitch clamp, smooth collision against buildings/trees/fences/pond

## Game features (same as the 2D version)
- Main menu (Continue / New Game / Settings), character select — girl → bachelors Milo/Theo/Sam, boy → Lily/Maya/Jade
- Choice-based dialog with relationship levels, level-gated jokes, gifts, flirting, quests, random encounters, "old city life" story talks
- **Voice acting** via Speech Synthesis API: distinct natural voice per character + per-line pitch variation
- Farming (till/plant/water/fertilize/harvest, scarecrow vs crows), Marla's shop, crafting, furnished home interior (bed with wake-time choice, computer, workbench, bookshelf, wardrobe, fridge, TV, Wi-Fi router; lamp + fireplace glow at night)
- Village animals: chickens by the farm, goats at the plaza, Biscuit the cow by the pond — they wander and can be petted for eggs/milk 🥚🥛
- Fast day/night cycle, weekly celebrations, sleep/pass-out with screen fades, localStorage saves
