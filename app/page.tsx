import { Suspense } from "react";
import { Home } from "./_components/home";
import { HomeActivity, HomeActivityFallback } from "./_components/home-activity";
import { getGames } from "./_lib/queries";

export default async function HomePage() {
  // El catálogo se cachea (`getGames` usa "use cache"). La actividad lee puntajes sin caché,
  // así que va en su propio <Suspense> y el resto de la Home sigue siendo estático.
  const games = await getGames();
  return (
    <Home
      games={games}
      activity={
        <Suspense fallback={<HomeActivityFallback />}>
          <HomeActivity />
        </Suspense>
      }
    />
  );
}
