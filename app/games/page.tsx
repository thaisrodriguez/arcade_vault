import type { Metadata } from "next";
import { Suspense } from "react";
import { Library, LibraryFallback } from "../_components/library";
import { getGamesWithStats } from "../_lib/queries";

export const metadata: Metadata = { title: "Biblioteca · Arcade Vault" };

// Las estadísticas (`best`, `plays`) salen de `scores` y no se cachean: van dentro de <Suspense>.
async function LibraryData() {
  const games = await getGamesWithStats();
  return <Library games={games} />;
}

export default function GamesPage() {
  return (
    <Suspense fallback={<LibraryFallback />}>
      <LibraryData />
    </Suspense>
  );
}
