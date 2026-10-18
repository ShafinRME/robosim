import "server-only";
import { database } from "./sql";
import type { Table, Tables } from "./schema";

const tables: Table[] = ["profiles", "session_limits", "simulation_sessions", "tutorial_progress", "robot_designs", "payments", "memberships", "reviews", "feedback", "test_submissions"];
const jsonColumns = new Set(["answers", "dh_parameters", "benchmark_results"]);
export type Scope = { userId: string | null; service?: boolean };
type Result<T> = { data: T | null; error: { message: string; code?: string } | null; count: number | null };
function identifier(value: string) {
  if (!/^[a-z_][a-z0-9_]*$/.test(value)) throw new Error("Invalid database identifier");
  return `"${value}"`;
}

// A server-only query layer. Values always use SQL parameters. Every regular
// client is scoped here, including queries whose callers forget a user filter.
export class Query<K extends Table, Single extends boolean = false> implements PromiseLike<Result<Single extends true ? Tables[K] : Tables[K][]>> {
  private operation: "select" | "insert" | "update" | "delete" = "select";
  private columns = "*";
  private values: Record<string, unknown> = {};
  private filters: { column: string; operator: string; value: unknown }[] = [];
  private alternatives: { column: string; value: string }[] = [];
  private sort: { column: string; ascending: boolean }[] = [];
  private maximum?: number;
  private offset = 0;
  private countRequested = false;
  private head = false;
  private one = false;
  constructor(private table: K, private scope: Scope) {
    if (!tables.includes(table)) throw new Error("Unknown application table");
  }
  select(columns = "*", options?: { count?: "exact"; head?: boolean }) {
    this.columns = columns; this.countRequested = options?.count === "exact"; this.head = options?.head ?? false; return this;
  }
  insert(values: Record<string, unknown>) { this.operation = "insert"; this.values = values; return this; }
  update(values: Record<string, unknown>) { this.operation = "update"; this.values = values; return this; }
  delete() { this.operation = "delete"; return this; }
  private filter(column: string, operator: string, value: unknown) { identifier(column); this.filters.push({ column, operator, value }); return this; }
  eq(column: string, value: unknown) { return this.filter(column, "=", value); }
  lt(column: string, value: unknown) { return this.filter(column, "<", value); }
  gte(column: string, value: unknown) { return this.filter(column, ">=", value); }
  is(column: string, value: null) { return this.filter(column, "IS", value); }
  not(column: string, operator: "is", value: null) { if (operator !== "is" || value !== null) throw new Error("Unsupported filter"); return this.filter(column, "IS NOT", null); }
  searchProfiles(search: string) { this.alternatives = ["first_name", "last_name", "email"].map(column => ({ column, value: `%${search}%` })); return this; }
  order(column: string, options: { ascending: boolean }) { identifier(column); this.sort.push({ column, ascending: options.ascending }); return this; }
  limit(value: number) { if (!Number.isInteger(value) || value < 0) throw new Error("Invalid limit"); this.maximum = value; return this; }
  range(from: number, to: number) { this.offset = Math.max(0, Math.floor(from)); return this.limit(Math.max(0, Math.floor(to - from + 1))); }
  single(): Query<K, true> { this.one = true; return this as unknown as Query<K, true>; }

  private async execute(): Promise<Result<Single extends true ? Tables[K] : Tables[K][]>> {
    type Data = Single extends true ? Tables[K] : Tables[K][];
    try {
      const params: unknown[] = [];
      const parameter = (value: unknown) => { params.push(value); return `$${params.length}`; };
      const name = identifier(this.table);
      const regular = !this.scope.service;
      const userId = this.scope.userId;
      const clauses: string[] = [];
      if (regular) {
        if (this.table === "feedback") {
          // Anonymous feedback rate checks may count a supplied email, never
          // read inbox contents. Feedback moderation is service-only.
          if (this.operation === "select" && !(this.head && this.filters.some(f => f.column === "email" && f.operator === "="))) throw new Error("Access denied");
          if (this.operation !== "select" && this.operation !== "insert") throw new Error("Access denied");
          if (this.operation === "insert" && (this.values.user_id ?? null) !== userId) throw new Error("Access denied");
        } else if (this.table === "reviews" && this.operation === "select") {
          clauses.push(`(t.is_approved = true${userId ? ` OR t.user_id = ${parameter(userId)}` : ""})`);
        } else {
          if (!userId) throw new Error("Not authenticated");
          const owner = this.table === "profiles" ? "id" : "user_id";
          if (this.operation === "insert") {
            if (this.values[owner] !== userId) throw new Error("Access denied");
          } else clauses.push(`t.${identifier(owner)} = ${parameter(userId)}`);
        }
        if (this.operation !== "select") {
          if (this.operation === "update" && ("id" in this.values || "user_id" in this.values)) throw new Error("Ownership cannot be changed");
          if (["profiles", "memberships"].includes(this.table)) throw new Error("Access denied");
          if (this.table === "payments" && this.operation !== "insert") throw new Error("Access denied");
          if (this.table === "payments" && (this.values.status !== "pending" || this.values.reviewed_by || this.values.reviewed_at)) throw new Error("Access denied");
          if (this.table === "reviews" && (this.operation !== "insert" || this.values.is_approved !== false || !userId || this.values.user_id !== userId)) throw new Error("Access denied");
        }
      }
      for (const filter of this.filters) {
        const col = `t.${identifier(filter.column)}`;
        clauses.push(filter.value === null ? `${col} ${filter.operator === "IS NOT" ? "IS NOT NULL" : "IS NULL"}` : `${col} ${filter.operator} ${parameter(filter.value)}`);
      }
      if (this.alternatives.length) clauses.push(`(${this.alternatives.map(f => `t.${identifier(f.column)} ILIKE ${parameter(f.value)}`).join(" OR ")})`);
      const where = clauses.length ? ` WHERE ${clauses.join(" AND ")}` : "";
      const projection = () => {
        let columns = this.columns;
        const join = columns.match(/profiles(?:![a-z0-9_]+)?\s*\(([^)]+)\)/);
        let profile = "";
        if (join) {
          if (!["reviews", "simulation_sessions", "memberships", "payments"].includes(this.table)) throw new Error("Unsupported relationship");
          const fields = join[1].split(",").map(s => s.trim());
          if (regular && fields.some(f => !["first_name", "university"].includes(f))) throw new Error("Access denied");
          profile = `(SELECT json_build_object(${fields.map(f => `'${identifier(f).slice(1, -1)}', p.${identifier(f)}`).join(", ")}) FROM public.profiles p WHERE p.id = t.user_id) AS profiles`;
          columns = columns.replace(join[0], "").replace(/,\s*$/, "");
        }
        const selected = columns.trim() === "*" ? "t.*" : columns.split(",").map(s => s.trim()).filter(Boolean).map(s => `t.${identifier(s)}`).join(", ");
        return [selected, profile].filter(Boolean).join(", ");
      };
      const sql = database();
      let count: number | null = null;
      let rows: unknown[];
      if (this.operation === "select") {
        const order = this.sort.length ? ` ORDER BY ${this.sort.map(s => `t.${identifier(s.column)} ${s.ascending ? "ASC" : "DESC"}`).join(", ")}` : "";
        const page = `${this.maximum !== undefined ? ` LIMIT ${this.maximum}` : ""}${this.offset ? ` OFFSET ${this.offset}` : ""}`;
        if (this.countRequested) {
          const results = await sql.transaction([
            sql.query(`SELECT count(*)::integer AS count FROM public.${name} t${where}`, params),
            ...(!this.head ? [sql.query(`SELECT ${projection()} FROM public.${name} t${where}${order}${page}`, params)] : []),
          ], { isolationLevel: "RepeatableRead", readOnly: true });
          count = Number(results[0][0].count); rows = this.head ? [] : results[1];
        } else rows = await sql.query(`SELECT ${projection()} FROM public.${name} t${where}${order}${page}`, params);
      } else if (this.operation === "delete") {
        rows = await sql.query(`DELETE FROM public.${name} t${where} RETURNING t.*`, params);
      } else {
        const keys = Object.keys(this.values);
        if (!keys.length) throw new Error("No values supplied");
        const value = (key: string) => {
          const v = this.values[key];
          return parameter(jsonColumns.has(key) && v !== null ? JSON.stringify(v) : v) + (jsonColumns.has(key) ? "::jsonb" : "");
        };
        if (this.operation === "insert") {
          rows = await sql.query(`INSERT INTO public.${name} AS t (${keys.map(identifier).join(", ")}) VALUES (${keys.map(value).join(", ")}) RETURNING t.*`, params);
        } else rows = await sql.query(`UPDATE public.${name} t SET ${keys.map(k => `${identifier(k)} = ${value(k)}`).join(", ")}${where} RETURNING t.*`, params);
      }
      // Normalize PostgreSQL timestamptz values to the ISO strings used by UI.
      const normalize = (v: unknown): unknown => {
        if (v instanceof Date) return v.toISOString();
        if (Array.isArray(v)) return v.map(normalize);
        if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, normalize(x)]));
        return v;
      };
      rows = normalize(rows) as unknown[];
      if (this.one && rows.length > 1) throw new Error("Expected one row");
      return { data: (this.head ? null : this.one ? rows[0] ?? null : rows) as Data | null, count, error: null };
    } catch (error) {
      const code = error && typeof error === "object" && "code" in error ? String(error.code) : undefined;
      console.error("[DATABASE] Query failed", { table: this.table, operation: this.operation, code });
      return { data: null, count: null, error: { message: "Database operation failed", code } };
    }
  }
  then<TResult1 = Result<Single extends true ? Tables[K] : Tables[K][]>, TResult2 = never>(
    onfulfilled?: ((value: Result<Single extends true ? Tables[K] : Tables[K][]>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> { return this.execute().then(onfulfilled, onrejected); }
}

export function scopedDatabase(scope: Scope) {
  return { from: <K extends Table>(table: K) => new Query(table, scope) };
}
