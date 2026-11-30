"use client";

import dynamic from "next/dynamic";

const Chessboard = dynamic(() => import("react-chessboard").then((mod) => mod.Chessboard), { ssr: false });

export default function PositionBoard({ fen }: { fen: string }) {
  return (
    <div className="position-board">
      <Chessboard options={{ position: fen, allowDragging: false }} />
    </div>
  );
}
