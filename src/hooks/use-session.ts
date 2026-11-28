import type { Session } from "@supabase/supabase-js";
import {
  useEffect,
  useState
} from "react";
import { supabase } from "../../lib/supabase";
export function useSession() {
  const [session, setSession]=
    useState<Session|null>(null);
  const [loading, setLoading]=useState(true);

  useEffect(() => {
    let active=true;
    let authEventReceived=false;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if(active&&!authEventReceived) {
          setSession(data.session);
          setLoading(false);
        }
      })
      .catch(() => {
        if(active) setLoading(false);
      });
    const {
      data: { subscription },
    }=supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        authEventReceived=true;
        if(active) {
          setSession(newSession);
          setLoading(false);
        }
      }
    );
    return () => {
      active=false;
      subscription.unsubscribe();
    };
  }, []);
  return { session, loading };
}
