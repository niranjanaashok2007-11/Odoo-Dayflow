import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  "https://forpvyetovokfeyngzoe.supabase.co",
  "sb_publishable_mlip-qhpYuiRW7Ql_sR3Vw_z_-K2mgz",
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  },
);
