Panda AI lesson-call motion assets

- call-background-empty-696.png: clean 696x1536 dark bokeh plate used by the active screen; call-background-empty.png is its high-resolution source, with no panda, text, controls, tone cards, or diagrams. It is used only while the lesson call is active.
- panda-idle.webp and panda-talk-*.webp: transparent 756x756 states composited from the supplied expression frames on one fixed panda base. WebP quality 96, no geometric scaling in the source files.
- panda-*-blink.webp: matching closed-eye states that replace both complete eye/lash regions in each mouth pose, so open lashes cannot remain visible behind the blink.
- approved-screen.png and pose-*.png: supplied source/reference images. approved-screen.png is not used as the call background.

The incoming-call image is unchanged. The lesson-call animation switches a single preloaded image element between these complete transparent states: mouth movement follows Panda AI voiceBusy, and one gentle blink closes and restores both eyelids and lashes. No GIF or video is used in the runtime.
