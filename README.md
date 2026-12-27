# claudeai-avalanche

A Chrome extension for the snow on claude.ai's new chat page.

![Rolling a snowball on the chat box, stacking a snowman, and snow filling the page](docs/avalanche.gif)

*Time is sped up in this recording.*

- **Endless snow.** claude.ai stops its snow when you go idle. This keeps it falling.
- **A speed button.** The double chevron beside the snowflake makes the snow fall and pile up 8 times faster.
- **Endless snowballs.** Drag along the snow on the chat box to roll a ball. It has no maximum size, and it keeps growing while it sits there. Stack two or three to make a snowman.
- **A page full of snow.** Leave the page open and the ground snow rises until it covers everything: about 3.5 hours at normal speed, 26 minutes sped up. Move the mouse through it to dig it out.

## Install

1. Download this repository (Code, then Download ZIP) and unzip it.
2. Open `chrome://extensions` and turn on Developer mode.
3. Click **Load unpacked** and choose the folder.
4. Reload claude.ai.

It needs Chrome 111 or later, and the snow has to be on in claude.ai.

## How it works

The extension runs one script, `snow.js`, before claude.ai's own code. It watches the page's modules load, makes small edits to the three that draw the snow, and leaves the rest alone. It collects nothing and sends nothing; the only thing it saves is whether the speed button is on.

The numbers at the top of `snow.js` set the speed, how quickly a resting ball grows, and when the ground snow starts and finishes filling the page.

## When claude.ai changes

The edits match claude.ai's current code, so an update there can break some of them. Any that no longer match are skipped and listed in the page console under `[claudeai-avalanche]`. To check them outside the browser, save claude.ai's snow modules in a folder and run `node test/patches.mjs <folder>`.

## Licence

MIT. An unofficial project, not affiliated with Anthropic.
