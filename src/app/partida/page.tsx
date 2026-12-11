import type { Metadata } from "next";
import { GameClient } from "@/components/game/GameClient";

export const metadata: Metadata = {
  title: "Partida",
};

export default function PartidaPage() {
  return <GameClient />;
}
