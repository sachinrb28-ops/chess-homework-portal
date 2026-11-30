"use client";

const symbols: Record<string, string> = {
  K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙",
  k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟",
};

export default function PositionBoard({ fen }: { fen: string }) {
  const ranks = fen.trim().split(/\\s+/)[0].split("/");
  const squares: { key: string; piece: string; light: boolean }[] = [];
  ranks.forEach((rank, row) => {
    let file = 0;
    for (const token of rank) {
      if (/^[1-8]$/.test(token)) {
        for (let i = 0; i < Number(token); i++, file++) squares.push({ key: String.fromCharCode(97 + file) + (8 - row), piece: "", light: (row + file) % 2 === 0 });
      } else {
        squares.push({ key: String.fromCharCode(97 + file) + (8 - row), piece: symbols[token] || "", light: (row + file) % 2 === 0 });
        file++;
      }
    }
  });
  return <div className="position-board" role="img" aria-label="Chess position">
    {squares.map(square => <div key={square.key} className={"board-square " + (square.light ? "board-light" : "board-dark")}>
      {square.piece && <span className="board-piece">{square.piece}</span>}
      {(square.key[0] === "a" || square.key[1] === "1") && <small>{square.key[0] === "a" ? square.key[1] : square.key[0]}</small>}
    </div>)}
  </div>;
}
