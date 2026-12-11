import { useEffect, useRef, useState } from "react";

const MAX_FILE_SIZE = 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(["pdf", "png", "jpg", "jpeg"]);

export function App() {
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [showProgress, setShowProgress] = useState(false);

  const timerRef = useRef(null);

  useEffect(() => {
    return () => clearInterval(timerRef.current);
  }, []);

  const handleFileChange = (event) => {
    const selectedFile = event.target.files?.[0];

    clearInterval(timerRef.current);
    setUploading(false);
    setFile(null);
    setError("");
    setStatus("");
    setProgress(0);
    setShowProgress(false);

    if (!selectedFile) return;

    const extension = selectedFile.name.split(".").pop().toLowerCase();

    if (!ALLOWED_EXTENSIONS.has(extension)) {
      setError("Choose a PDF, PNG, JPG, or JPEG file.");
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("The file must not exceed 1 MB.");
      return;
    }

    setFile(selectedFile);
  };

  const handleUpload = () => {
    if (!file || uploading) return;

    clearInterval(timerRef.current);
    setError("");
    setStatus("");
    setProgress(0);
    setShowProgress(true);
    setUploading(true);

    let currentProgress = 0;

    timerRef.current = setInterval(() => {
      currentProgress = Math.min(currentProgress + 10, 100);
      setProgress(currentProgress);

      if (file.name === "upload-error.pdf" && currentProgress >= 50) {
        clearInterval(timerRef.current);
        timerRef.current = null;
        setUploading(false);
        setError("Upload failed. Please try again.");
        return;
      }

      if (currentProgress === 100) {
        clearInterval(timerRef.current);
        timerRef.current = null;
        setUploading(false);
        setStatus("Upload completed successfully.");
      }
    }, 50);
  };

  return (
    <main>
      <h1>File Upload Form</h1>

      <div>
        <label>
          Choose a file
          <input
            type="file"
            accept=".pdf,.png,.jpg,.jpeg"
            onChange={handleFileChange}
            disabled={uploading}
          />
        </label>

        {file && <p>{file.name}</p>}

        <button
          type="button"
          onClick={handleUpload}
          disabled={!file || uploading}
        >
          Upload
        </button>
      </div>

      {showProgress && (
        <div
          role="progressbar"
          aria-label="Upload progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          {progress}%
        </div>
      )}

      <p role="status">{status}</p>
      <p role="alert">{error}</p>
    </main>
  );
}
