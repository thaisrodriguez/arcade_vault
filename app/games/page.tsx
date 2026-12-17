import type { Metadata } from "next";
import { Library } from "../_components/library";

export const metadata: Metadata = { title: "Biblioteca · Arcade Vault" };

export default function GamesPage() {
  return <Library />;
}
