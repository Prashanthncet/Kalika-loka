import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Lost at Sea",
  description: "This page drifted away. Shake the window to bring it back to shore.",
};

/**
 * App-wide 404: "Lost at Sea".
 * The scene is the TideLab-style 404 (water tank, floating ice 404, winter mode, sound) built as a
 * self-contained app, served from /lost-at-sea/index.html and shown here full screen. It keeps
 * WebGL, physics and audio out of the Next bundle, and the app's theme cannot clash with it.
 */
export default function NotFound() {
  return (
    <main style={{ position: "fixed", inset: 0, background: "#06070a" }}>
      <iframe
        src="/lost-at-sea/index.html"
        title="Lost at Sea: this page sank"
        style={{ display: "block", width: "100%", height: "100%", border: 0 }}
      />
      <noscript>
        <p style={{ position: "absolute", inset: "45% 0 auto", textAlign: "center", color: "#eafaf6", fontFamily: "system-ui, sans-serif" }}>
          This page sank. <a href="/dashboard" style={{ color: "#8fe6d8" }}>Back to Akshara Loka</a>
        </p>
      </noscript>
    </main>
  );
}
