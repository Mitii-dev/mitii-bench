Implement undo and redo functionality for the text editor.

- Undo should restore the text before the previous editing session.
- Redo should restore text that was undone.
- Treat continuous typing as one editing session; ending the session by leaving the editor commits that edit.
- Making a new edit after undo should clear the redo history.
- Disable Undo and Redo when no changes are available in their respective directions.

Keep the existing editor and its Undo and Redo controls.

Use the existing Next.js App Router starter.
