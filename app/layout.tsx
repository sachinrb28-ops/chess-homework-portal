export const metadata = {
  title: "Chess Homework Portal",
  description: "Simple chess homework portal for kids",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
