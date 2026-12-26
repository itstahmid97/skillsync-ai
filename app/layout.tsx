import "@fontsource-variable/inter";
import "./globals.css";
export const metadata = {
  title: "SkillSync AI · Education meets industry",
  description:
    "Explore employer demand, student skills and curriculum impact at Meridian University of Technology. Interactive demonstration.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
