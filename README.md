# 🌻 Petalbrook — Village Days

A cozy mobile farming & village-life game (Stardew-like) that runs in any mobile browser — no install, no dependencies, fully offline.

## Play
Open `index.html` in a browser (mobile or desktop). On desktop use WASD/arrows to move, `E`/`Space` to interact, `Q` to change tool, `F` to use tool, `I` inventory, `C` crafting, `Esc` menu. On mobile use the on-screen joystick and A/B/tool buttons.

## Features
- **Main menu** with Continue (auto-saved), New Game, and Settings
- **Character select**: play as a girl (romance: Milo the blacksmith, Theo the librarian, Sam the musician) or a boy (romance: Lily the florist, Maya the vet, Jade the artist)
- **Story**: you moved from the big city — every villager has real conversations about your old city life, rent, subways and everyday struggles
- **Dialog system** with choices, relationship levels (Stranger → Partner), jokes that unlock as you get closer, gifts, flirting, and fetch quests
- **Voice acting**: every line is spoken aloud using the device's speech voices, each character with their own pitch/rate (toggle in Settings; falls back to chiptune blips)
- **Farming**: till, plant (turnip/potato/strawberry/pumpkin), water, fertilize, harvest; scarecrow vs. crow encounters
- **Crafting**: fertilizer, scarecrow, jam, pickles, bouquet, and a Wi-Fi Router (better internet than your old apartment)
- **Shop**: buy seeds/tools/coffee, sell produce; Market Monday discounts; closed Sundays
- **Home interior** with bed (choose your wake-up time when sleeping), computer full of old city emails, workbench
- **Day/night cycle** at adjustable speed, fireflies at night, pass out at 2 AM if you stay up too late
- **Weekly celebrations**: Market Monday, Potluck Wednesday, Movie Night Friday, Village Festival Saturday, Restful Sunday
- **Random encounters** with neighbours: snacks, lost items, crows, gossip
- **Progress saving** to localStorage (auto-save every night + manual save)

## Tech
Vanilla HTML5 Canvas + WebAudio + Web Speech API. Zero dependencies, single folder, works from `file://`.

## Graphics & voices
- True **pixel art**: the game renders on a 640×360 low-res canvas (16 px tiles, hand-drawn outlined 14×18 character sprites) and is upscaled with `image-rendering: pixelated`; ambient life (swaying grass, water sparkles, butterflies, chimney smoke, glowing windows and lantern light at night, fireflies) plus an animated village backdrop behind the title menu
- **Voice acting**: every line is spoken with the device's natural speech voices; each character has a distinct preferred voice (archetype + name matching, e.g. Samantha/Daniel/Fred) plus per-line pitch/rate variation
