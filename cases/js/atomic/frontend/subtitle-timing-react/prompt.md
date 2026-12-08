# Subtitle Timing Editor

Build a subtitle timing editor that allows users to edit subtitle cues, detect overlapping time ranges, shift all cue timings, and export subtitles as SRT or WebVTT.

## Requirements

1. Display an initial list of subtitle cues.
2. Each cue must contain:
   - Cue number
   - Start time in seconds
   - End time in seconds
   - Subtitle text
3. Allow users to edit each cue's start time, end time, and text.
4. Detect overlapping cues and display the cue numbers involved.
5. Recalculate overlap information whenever cue timings change.
6. Allow users to shift every cue's start and end times by a configurable offset in seconds.
7. Support both positive and negative timing offsets.
8. Reject a shift if it would make any cue's start time negative. Do not partially update the cues.
9. Validate that cue start times are non-negative and end times are greater than start times.
10. Export valid cues as SRT or WebVTT.
11. Sort exported cues by start time and assign sequential SRT numbering.
12. Display generated subtitle content in a read-only output area.

## Behavior

- Initialize with at least three editable subtitle cues.
- Editing a cue must immediately update its displayed values and overlap status.
- Two cues overlap when one cue starts before the other cue ends and the other cue starts before the first cue ends.
- Cues that touch at an exact boundary are not overlapping.
- Overlap detection must work regardless of the order in which cues appear in the editor.
- Invalid cue timing must be visibly identified.
- Export must be disabled while any cue has invalid timing.
- Applying a valid shift must preserve each cue's duration.
- Applying an invalid shift must leave every cue unchanged and display an error.
- SRT timestamps must use `HH:MM:SS,mmm`.
- WebVTT timestamps must use `HH:MM:SS.mmm` and begin with the `WEBVTT` header.
- Export must use chronological ordering, regardless of editor display order.
- Editing or shifting cues must clear previously generated export content.

## Interface

Use these required `data-testid` values:

- `subtitle-editor`
- `cue-list`
- `cue-item`
- `cue-start-{id}`
- `cue-end-{id}`
- `cue-text-{id}`
- `cue-error`
- `overlap-count`
- `overlap-list`
- `shift-amount`
- `apply-shift`
- `shift-error`
- `export-format`
- `export-subtitles`
- `export-output`

The interface must also provide:

- A visible cue count.
- An overlap count.
- A clear list of overlapping cue pairs.
- A timing shift input and action button.
- An export format selector with SRT and WebVTT options.
- A read-only export output area.

## Implementation

Implement the application in `src/App.jsx`.

Use React state and local browser functionality only. Do not require a backend, external subtitle service, or additional packages. Keep styling inline in the component.
