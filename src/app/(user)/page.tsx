import type { Metadata } from "next";
import { HomeScreen } from "@/ui/home/home-screen";

export const metadata: Metadata = { title: "Home" };
export const instant = false;

export default function HomePage() {
  return <HomeScreen />;
}
