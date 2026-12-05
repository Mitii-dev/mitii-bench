# Gesture Media Viewer

Build a responsive React media viewer that lets users preview images and videos with touch, pointer, mouse, and keyboard interactions. Implement the complete experience in `src/App.jsx` using the existing `react-js` starter.

## Requirements

1. Display a media gallery containing multiple images and at least one video.
2. Open the selected item in a viewer with previous/next navigation.
3. Support zoom in, zoom out, and reset controls. Zoom must have a defined minimum and maximum scale.
4. Support pinch-to-zoom on touch devices and wheel-based zoom on pointer devices.
5. Support panning when the media is zoomed. Constrain movement so the media cannot be dragged completely outside the viewer.
6. Support swipe navigation between media items when the media is not zoomed. A swipe must not trigger navigation while the user is performing a zoom or pan gesture.
7. Provide keyboard controls:
   - `ArrowLeft` and `ArrowRight`: navigate between items.
   - `+` or `=`: zoom in.
   - `-`: zoom out.
   - `0`: reset zoom and position.
   - `Escape`: close the viewer.
8. Video previews must expose native playback controls. Changing media or closing the viewer must stop playback.
9. Reset must restore the selected media to its initial scale and position.
10. Keep controls usable on narrow screens and support touch interaction without relying on hover.

## Behavior

- The viewer starts closed. Selecting a gallery item opens that item.
- Previous and next navigation must wrap around at the beginning and end of the gallery.
- Zoom must remain within the supported scale range; repeated zoom actions must not exceed either boundary.
- Panning is available only when the media is zoomed beyond its base scale.
- Pinch gestures must use the distance between two active touch pointers to update zoom.
- When a pointer is released, remaining pointers must not leave the viewer stuck in a dragging or pinching state.
- A swipe should navigate only when its horizontal movement exceeds a reasonable threshold and its vertical movement does not indicate scrolling.
- Reset must work after zooming, panning, and changing media.
- Keyboard shortcuts must not interfere with typing in editable controls.
- Event listeners and pointer state must be cleaned up when the viewer closes or the component unmounts.

## Interface

Provide:

- A gallery with selectable image/video items.
- A viewer with a media stage, close button, previous/next buttons, zoom-in/zoom-out buttons, and reset button.
- A visible zoom percentage.
- An accessible label for each control.
- These required test IDs:
  - `gesture-media-viewer`
  - `media-gallery`
  - `media-item-0`
  - `media-stage`
  - `viewer-media`
  - `close-viewer`
  - `previous-media`
  - `next-media`
  - `zoom-in`
  - `zoom-out`
  - `reset-view`
  - `zoom-level`

Use semantic buttons and meaningful image alternative text. Implement all UI and styling in `src/App.jsx`; do not add a separate CSS file or install a gesture library.
