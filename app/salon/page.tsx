import type { Metadata } from "next";
import { HallOfFame } from "../_components/hall-of-fame";

export const metadata: Metadata = { title: "Salón de la Fama · Arcade Vault" };

export default function HallPage() {
  return <HallOfFame />;
}
