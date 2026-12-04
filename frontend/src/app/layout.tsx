import type { Metadata, Viewport } from "next";
import { MotionProvider } from "@/components/motion";
import ThemeRegistry from "@/theme/ThemeRegistry";

export const metadata: Metadata = {
  title: { default: "English Tutor", template: "%s · English Tutor" },
  description: "Learn English step by step with an AI tutor, Kannada support and speaking practice.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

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
