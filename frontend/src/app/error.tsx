"use client";
import BackendError from "@/components/BackendError";

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return <BackendError error={error} reset={reset} />;
}
