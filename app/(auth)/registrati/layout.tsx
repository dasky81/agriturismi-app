import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mandaci i link del tuo agriturismo — agriturismi.app",
  description:
    "Candidati gratuitamente: inviaci i link e prepareremo la tua scheda.",
  robots: { index: false, follow: true },
};

export default function RegistratiLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
