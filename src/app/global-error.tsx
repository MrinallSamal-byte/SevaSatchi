"use client";

import { useEffect } from "react";

/**
 * Root error boundary — catches errors in the root layout itself. Must render
 * its own <html>/<body>. Kept dependency-free so it works even if app providers
 * failed to mount.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[global error]", error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "Georgia, 'Times New Roman', serif",
          background: "#f7f6f3",
          color: "#1b2433",
          padding: "1rem",
        }}
      >
        <div
          style={{
            maxWidth: "28rem",
            textAlign: "center",
            border: "1px solid #d2d6dd",
            background: "#fff",
            borderRadius: "1rem",
            padding: "1.5rem",
          }}
        >
          <h1 style={{ fontSize: "1.25rem", fontWeight: 700, margin: 0 }}>
            Something went wrong
          </h1>
          <p lang="hi" style={{ margin: "0.25rem 0 0", color: "#5b6672" }}>
            कुछ गड़बड़ हो गई
          </p>
          <p style={{ marginTop: "0.75rem", fontSize: "0.9rem", lineHeight: 1.6, color: "#5b6672" }}>
            Please try again. If it keeps happening, visit your nearest Common
            Service Centre (CSC) or call 1800-111-555.
            <br />
            <span lang="hi">
              कृपया पुनः प्रयास करें। यदि समस्या बनी रहे, तो नज़दीकी CSC पर जाएँ या
              1800-111-555 पर कॉल करें।
            </span>
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              marginTop: "1.25rem",
              height: "2.5rem",
              padding: "0 1.25rem",
              background: "#1c3a6b",
              color: "#fff",
              border: "none",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Try again / पुनः प्रयास करें
          </button>
        </div>
      </body>
    </html>
  );
}
