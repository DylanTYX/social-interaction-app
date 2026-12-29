import type { SupabaseClient } from "@supabase/supabase-js";

import { ilikeAny } from "@/shared/server/query";

export interface ListDocumentsOptions {
  limit?: number;
  query?: string;
}

/** The reads and writes resumes and job descriptions have in common. */
export function createDocumentStore<Row, Document>(config: {
  table: "resumes" | "job_descriptions";
  columns: string;
  searchColumns: readonly string[];
  fromRow: (row: Row) => Document;
}) {
  const { table, columns, searchColumns, fromRow } = config;

  async function get(
    supabase: SupabaseClient,
    id: string,
  ): Promise<Document | null> {
    const { data, error } = await supabase
      .from(table)
      .select(columns)
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    return data ? fromRow(data as Row) : null;
  }

  return {
    get,

    async list(
      supabase: SupabaseClient,
      { limit = 20, query }: ListDocumentsOptions = {},
    ): Promise<Document[]> {
      let request = supabase
        .from(table)
        .select(columns)
        .order("created_at", { ascending: false });

      const search = ilikeAny(searchColumns, query);
      if (search) request = request.or(search);

      const { data, error } = await request.limit(limit);
      if (error) throw error;
      return (data ?? []).map((row) => fromRow(row as Row));
    },

    async insert(
      supabase: SupabaseClient,
      values: Record<string, unknown>,
    ): Promise<Document> {
      const { data, error } = await supabase
        .from(table)
        .insert(values)
        .select(columns)
        .single();

      if (error) throw error;
      return fromRow(data as Row);
    },

    /** An empty patch reads the row back unchanged. */
    async update(
      supabase: SupabaseClient,
      id: string,
      values: Record<string, unknown>,
    ): Promise<Document | null> {
      if (Object.keys(values).length === 0) return get(supabase, id);

      const { data, error } = await supabase
        .from(table)
        .update(values)
        .eq("id", id)
        .select(columns)
        .maybeSingle();

      if (error) throw error;
      return data ? fromRow(data as Row) : null;
    },

    async remove(supabase: SupabaseClient, id: string): Promise<void> {
      const { error } = await supabase.from(table).delete().eq("id", id);
      if (error) throw error;
    },
  };
}

/**
 * Over-length text is shortened rather than refused, and its original length is
 * stored so the library can say what was dropped.
 */
export function capDocumentText(
  text: string,
  maxChars: number,
): { raw_text: string; truncated_from: number | null } {
  return {
    raw_text: text.slice(0, maxChars),
    truncated_from: text.length > maxChars ? text.length : null,
  };
}
