Panda AI lesson-call motion assets

- `call-background-empty-696.png` is the fixed 696×1536 dark bokeh background used while the lesson call is active. It contains no panda, text, controls, tone cards, or diagrams.
- `panda-idle.webp` and `panda-talk-*.webp` are complete transparent panda states on one fixed base. Each file retains its native aspect ratio.
- `panda-*-blink.webp` are matching closed-eye states that replace both eyelid and lash regions in each mouth pose.

The existing incoming-call image remains unchanged. The lesson-call animation switches one preloaded image element between complete transparent WebP states: mouth movement follows Panda AI speech, and one gentle blink closes and restores both eyelids and lashes. Runtime uses no GIF or video.
