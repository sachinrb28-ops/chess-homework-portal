import "./globals.css";

export const metadata = {
  title: "Chessmate | Homework Portal",
  description: "Chess homework and student progress portal for Brilliance Chess Academy",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
