interface SupabasePublicEnv {
  url: string;
  anonKey: string;
}

let cachedPublicEnv: SupabasePublicEnv | null = null;

/** Supabase renamed the anon key to "publishable"; either works. */
function readPublicAnonKey(): string | undefined {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    undefined
  );
}

export function getSupabasePublicEnv(): SupabasePublicEnv {
  if (cachedPublicEnv) return cachedPublicEnv;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = readPublicAnonKey();

  if (!url || !anonKey) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) in your environment.",
    );
  }

  cachedPublicEnv = { url, anonKey };
  return cachedPublicEnv;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && readPublicAnonKey());
}
