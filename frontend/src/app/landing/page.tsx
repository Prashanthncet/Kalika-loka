import type { Metadata } from "next";
import Landing from "@/components/landing/Landing";

export const metadata: Metadata = {
  title: "Speak English without the fear",
  description: "Akshara Loka: a voice-first English tutor for Kannada-speaking students. One gentle correction at a time, an AI classroom, a study path, and it runs fully offline.",
};

export default function LandingPage() {
  return <Landing />;
}
