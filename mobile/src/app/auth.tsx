import { Redirect, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Alert } from "react-native";
import { Loading } from "@/components/nota/ui";
import { supabase } from "@/lib/supabase";

/**
 * Google OAuth return (nota://auth?code=… / notaresto://auth?code=…). On Android the deep link can open
 * this route instead of resolving openAuthSessionAsync, so the PKCE code is exchanged here too.
 */
export default function AuthCallback() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  const [done, setDone] = useState(false);
  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      // The browser-session path may already have exchanged it; a code works only once.
      if (code && !data.session) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        const { data: now } = await supabase.auth.getSession();
        if (error && !now.session) Alert.alert("Gagal masuk", "Login Google tidak selesai. Coba lagi.");
      }
      setDone(true);
    })();
  }, [code]);
  return done ? <Redirect href="/" /> : <Loading />;
}
