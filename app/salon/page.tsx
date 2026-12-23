import type { Metadata } from "next";
import { Suspense } from "react";
import { HallFallback, HallOfFame } from "../_components/hall-of-fame";
import { getGames, getLeaderboards, getMyBests } from "../_lib/queries";

export const metadata: Metadata = { title: "Salón de la Fama · Arcade Vault" };

// Los puntajes y la sesión no se cachean: se leen en cada petición, dentro de <Suspense>.
async function HallData() {
  const [games, leaderboards, myBests] = await Promise.all([
    getGames(),
    getLeaderboards(12),
    getMyBests(),
  ]);
  return <HallOfFame games={games} leaderboards={leaderboards} myBests={myBests} />;
}

export default function HallPage() {
  return (
    <Suspense fallback={<HallFallback />}>
      <HallData />
    </Suspense>
  );
}
