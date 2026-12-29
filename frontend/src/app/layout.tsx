import type { Metadata, Viewport } from "next";
import { MotionProvider } from "@/components/motion";
import ThemeRegistry from "@/theme/ThemeRegistry";

export const metadata: Metadata = {
  title: { default: "Akshara Loka · ಅಕ್ಷರ ಲೋಕ", template: "%s · Akshara Loka" },
  description: "Akshara Loka: learn English step by step with an offline AI tutor, Kannada support, speaking practice and an AI classroom.",
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4eee4" },
    { media: "(prefers-color-scheme: dark)", color: "#170f0a" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <ThemeRegistry>
          <MotionProvider>{children}</MotionProvider>
        </ThemeRegistry>
      </body>
    </html>
  );
}
