import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mainframe Access • Studio Administration",
  description: "Secure authentication mainframe for Sanskar's studio and portfolio content manager.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
