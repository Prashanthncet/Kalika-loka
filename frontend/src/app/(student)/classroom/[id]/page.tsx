"use client";
import { useParams } from "next/navigation";
import Player from "@/components/classroom/Player";

export default function ClassroomLessonPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <>
      <title>AI Classroom · Akshara Loka</title>
      <Player id={id} />
    </>
  );
}
