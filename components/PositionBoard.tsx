"use client";

import dynamic from "next/dynamic";

const Chessboard = dynamic(() => import("@mirasen/react-chessboard").then((mod) => mod.Chessboard), { ssr: false });

export default function PositionBoard({ fen }: { fen: string }) {
  return (
    <div className="position-board">
      <Chessboard position={{ id: fen, position: fen }} />
    </div>
  );
}
