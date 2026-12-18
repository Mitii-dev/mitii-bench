Build a file upload form in `src/App.jsx`.

- Allow PDF, PNG, JPG, and JPEG files up to 1 MB (1,048,576 bytes). Reject unsupported files and files larger than the limit.
- Let the user see the selected file name. Keep the Upload button disabled until a valid file is selected.
- When the user uploads a file, simulate the upload locally without calling an API. Show a progress indicator with a percentage that advances during the upload and reaches 100% when successful.
- Show appropriate success or error feedback. For testing, selecting a file named `upload-error.pdf` should simulate an upload failure.

Use an accessible label of "Choose a file" for the file input and "Upload" for the upload button. Make the progress and feedback accessible to users of assistive technology.
