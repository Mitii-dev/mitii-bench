# Speech Command Interface

Build a browser-based Speech Command Interface in `src/App.jsx` using React.

## Core functionality

Allow users to control the application using spoken commands through the browser's Web Speech API.

Support these commands:

| Command          | Action                                                        |
| ---------------- | ------------------------------------------------------------- |
| "increase count" | Increase the displayed count by one                           |
| "decrease count" | Decrease the displayed count by one, without going below zero |
| "reset count"    | Reset the count to zero                                       |
| "toggle theme"   | Switch between light and dark themes                          |
| "show help"      | Display the available voice commands                          |

Commands should be case-insensitive and should ignore surrounding whitespace and common trailing punctuation.

## Speech recognition

- Use `SpeechRecognition` with `webkitSpeechRecognition` as a browser compatibility fallback.
- Configure recognition for a single command at a time.
- Display whether recognition is supported, listening, or idle.
- Display the recognized transcript.
- Execute the corresponding action when a recognized command matches a supported intent.
- Display a useful message when a command is not recognized.
- Handle recognition errors, including permission denial and unavailable microphone access.
- Allow the user to stop active recognition.

## Text command fallback

Provide an accessible text input and submit button so users can execute the same commands without a microphone.

The typed command must use the same intent-handling logic as spoken commands.

## Interface requirements

- Show the current count.
- Provide controls to start and stop speech recognition.
- Show the current recognition status.
- Show the most recently recognized or submitted command.
- Provide a visible feedback message after command execution.
- Provide a help section listing supported commands.
- Provide a way to clear the displayed transcript and feedback.
- Support light and dark themes.

## Accessibility

- Use semantic HTML elements and properly associated labels.
- Give icon-only or otherwise unlabeled controls accessible names.
- Announce recognition status and command feedback using appropriate live regions.
- Ensure all functionality is available through keyboard-accessible controls.
- Do not make speech recognition the only way to operate the interface.

## Implementation constraints

- Implement the complete interface in `src/App.jsx`.
- Use React state for application state.
- Use inline styles; do not create a separate CSS file.
- Do not install additional dependencies.
- Handle unsupported browsers without crashing or disabling the text-command fallback.
