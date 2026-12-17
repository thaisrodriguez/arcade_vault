import type { Metadata } from "next";
import { About } from "../_components/about";

export const metadata: Metadata = { title: "Acerca de · Arcade Vault" };

export default function AboutPage() {
  return <About />;
}
