import { workspace, seed, type Store } from "./data";
export const storageKey = "skillsync:demo:v1";
export function load() {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) return { data: workspace.parse(JSON.parse(raw)), notice: "" };
    return { data: seed(), notice: "" };
  } catch {
    return {
      data: seed(),
      notice: "Saved data could not be read. Restored sample records.",
    };
  }
}
export function save(data: Store) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
export async function connect(onChange: (data: Store) => void) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return;
  const { createClient } = await import("@supabase/supabase-js");
  const client = createClient(url, key, {
    auth: { storageKey: "skillsync:anonymous", detectSessionInUrl: false },
  });
  const user =
    (await client.auth.getSession()).data.session?.user ??
    (await client.auth.signInAnonymously()).data.user;
  if (!user?.is_anonymous) throw Error();
  const name = "skillsync_demo_v1";
  const { data, error } = await client
    .from(name)
    .select("payload")
    .eq("owner_id", user.id)
    .maybeSingle();
  if (error) throw error;
  let latest = "";
  const channel = client
    .channel("skillsync")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: name,
        filter: "owner_id=eq." + user.id,
      },
      (event) => {
        if ("updated_at" in event.new && event.new.updated_at > latest) {
          const d = workspace.safeParse(event.new.payload);
          if (d.success) {
            latest = event.new.updated_at;
            onChange(d.data);
          }
        }
      },
    )
    .subscribe();
  let pending = Promise.resolve();
  return {
    data: data ? workspace.parse(data.payload) : undefined,
    close: () => client.removeChannel(channel),
    write: (payload: Store) => {
      const updated_at = new Date().toISOString();
      latest = updated_at;
      pending = pending.then(async () => {
        const { error } = await client
          .from(name)
          .upsert({ owner_id: user.id, payload, updated_at });
        if (error) throw error;
      });
      return pending;
    },
  };
}
