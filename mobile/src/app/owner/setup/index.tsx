import { Redirect } from "expo-router";
import { useRestaurant } from "@/features/owner/restaurant";

/** Resume the wizard at the first unfinished step (like web /owner/setup). */
export default function SetupIndex() {
  const { restaurant: r } = useRestaurant();
  if (!r) return <Redirect href="/owner/setup/profil" />;
  return <Redirect href={r.setup_step <= 1 ? "/owner/setup/menu" : "/owner/setup/meja"} />;
}
