"use client";

import { useCallback, useRef, useState } from "react";

type SummarizedNotes = string[];

export default function HomePage() {
  const [notes, setNotes] = useState<SummarizedNotes>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const reset = useCallback(() => {
    setNotes([]);
    setError(null);
  }, []);

  const summarize = useCallback(async (file: File) => {
    reset();
    setFileName(file.name);
    setIsLoading(true);

    try {
      if (file.type !== "application/pdf") {
        throw new Error("Please upload a PDF file.");
      }

      if (file.size > 25 * 1024 * 1024) {
        throw new Error("PDF size limit is 25 MB for quick processing.");
      }

      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/summarize", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const details = await response.json().catch(() => ({}));
        throw new Error(details?.error ?? "Failed to summarize the PDF.");
      }

      const data = (await response.json()) as { notes: string[] };
      setNotes(data.notes);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Something went wrong.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [reset]);

  const handleFileChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (file) {
        await summarize(file);
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      }
    },
    [summarize],
  );

  const handleDrop = useCallback(
    async (event: React.DragEvent<HTMLLabelElement>) => {
      event.preventDefault();
      const file = event.dataTransfer.files?.[0];
      if (file) {
        await summarize(file);
      }
    },
    [summarize],
  );

  const handleDragOver = useCallback((event: React.DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
  }, []);

  const handlePaste = useCallback(
    async (event: React.ClipboardEvent<HTMLDivElement>) => {
      const file = Array.from(event.clipboardData.files).find(
        (item) => item.type === "application/pdf",
      );
      if (file) {
        await summarize(file);
      }
    },
    [summarize],
  );

  const handleSample = useCallback(async () => {
    const response = await fetch("/sample.pdf");
    const blob = await response.blob();
    const file = new File([blob], "sample.pdf", { type: "application/pdf" });
    await summarize(file);
  }, [summarize]);

  return (
    <main className="container">
      <div
        className="hero"
        onPaste={handlePaste}
        role="presentation"
      >
        <header className="hero__header">
          <span className="hero__tag">Study smarter</span>
          <h1>Turn any PDF into bullet-point study notes</h1>
          <p>
            Drop a PDF from lectures, research papers, or textbooks and get a
            focused, point-wise summary ready for revision in seconds.
          </p>
        </header>

        <section className="upload">
          <label
            className="upload__dropzone"
            onDragOver={handleDragOver}
            onDrop={handleDrop}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf"
              hidden
              onChange={handleFileChange}
            />
            <div>
              <span className="upload__icon" aria-hidden>📄</span>
              <p>
                Drag & drop your PDF here,{" "}
                <button
                  type="button"
                  className="upload__browse"
                  onClick={() => fileInputRef.current?.click()}
                >
                  browse
                </button>{" "}
                or paste directly.
              </p>
              <p className="upload__hint">Supports PDFs up to 25 MB.</p>
              <div className="upload__actions">
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={handleSample}
                  disabled={isLoading}
                >
                  Try with sample PDF
                </button>
              </div>
            </div>
          </label>

          {fileName && (
            <p className="upload__filename">
              Processing <strong>{fileName}</strong>…
            </p>
          )}

          {isLoading && (
            <div className="upload__loader">
              <span className="loader" aria-hidden />
              <span>Generating study notes…</span>
            </div>
          )}

          {error && <p className="upload__error">{error}</p>}
        </section>

        {notes.length > 0 && (
          <section className="notes">
            <h2>Your study notes</h2>
            <ul>
              {notes.map((note, index) => (
                <li key={`${note}-${index}`}>{note}</li>
              ))}
            </ul>
          </section>
        )}

        {!isLoading && !error && notes.length === 0 && (
          <section className="tips">
            <h3>Tips for better summaries</h3>
            <ul>
              <li>Highlight more structured PDFs for the best results.</li>
              <li>
                Paste PDFs directly from your clipboard — perfect for quick
                exports.
              </li>
              <li>
                Combine the notes with your own context to create full study
                guides.
              </li>
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
