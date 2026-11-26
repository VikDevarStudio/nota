import { Redirect } from "expo-router";
import { APP } from "@/lib/api";
import { useSession } from "@/lib/session";

/** "/" is the always-available entry: send the user to the right place for their auth state and app variant. */
export default function Index() {
  const { session, profile, recovering } = useSession();
  if (!session) return <Redirect href="/masuk" />;
  if (recovering) return <Redirect href="/sandi-baru" />;
  if (!profile?.username) return <Redirect href="/lengkapi-profil" />;
  return <Redirect href={APP === "owner" ? "/owner" : "/jelajah"} />;
}
