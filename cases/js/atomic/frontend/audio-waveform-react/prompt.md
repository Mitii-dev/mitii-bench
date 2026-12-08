# Audio Waveform Trimmer

Build an audio waveform trimmer in React. Users must be able to load an audio file, inspect its waveform, select a precise time range, preview that selection, and export the trimmed audio.

## Audio loading

- Provide an audio file input accepting common browser-supported audio formats.
- Decode the selected file using the browser's Web Audio API.
- Display the decoded audio duration.
- Show a useful error when the file cannot be decoded.
- Loading another file must reset the previous selection and playback state.

## Waveform

- Render a waveform based on the decoded audio samples, not a static decorative waveform.
- Display the waveform across the full audio duration.
- Visually distinguish the selected range from the unselected portions.
- Update the waveform selection whenever the range changes.

## Range selection

- Provide independently adjustable start and end positions.
- Support precise time entry with a resolution of 0.01 seconds.
- Keep the selection within the audio duration.
- Enforce start < end and prevent an empty or invalid selection.
- Display the selected start, end, and total duration.
- Provide a visible indication of the selected range.

## Preview

- Provide a Preview button that plays only the selected range.
- Provide a Stop button that stops playback immediately.
- Prevent overlapping preview playback.
- Reset the playback state when playback ends or a different audio file is loaded.

## Trimming and export

- Provide a Trim and Download action.
- Export only the selected audio segment as a valid WAV file.
- Preserve the source sample rate and channel count.
- Do not modify the original decoded audio buffer.
- Disable preview and trimming until a valid audio file is loaded.
- Show an error if trimming or export fails.

## Required test IDs

Use these exact `data-testid` values:

- `audio-waveform-trimmer` — main container
- `audio-file` — audio file input
- `waveform` — waveform visualization
- `selection-start` — numeric start-time input
- `selection-end` — numeric end-time input
- `selection-start-slider` — start-time range control
- `selection-end-slider` — end-time range control
- `selected-range` — selected range summary
- `preview-audio` — preview action
- `stop-audio` — stop action
- `trim-audio` — trim and download action
- `audio-duration` — source duration
- `audio-error` — visible error message
- `playback-status` — playback status

## Implementation constraints

- Implement the application in `src/App.jsx`.
- Use React state and refs for application state and audio resources.
- Use browser-native Web Audio APIs; do not add third-party audio libraries.
- Keep styling in `src/App.jsx`.
- Release audio resources and stop active playback when the component unmounts.
