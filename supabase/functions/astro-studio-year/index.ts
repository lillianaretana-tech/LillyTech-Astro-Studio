import * as Astronomy from "npm:astronomy-engine@2.1.19";
import "../../../astro-engine.js";
import "../../../astro-reading.js";
import "../../../year-guide.js";

const runtime = globalThis as typeof globalThis & {
  Astronomy: typeof Astronomy;
  YearGuide: {
    generate(profile: unknown): { annual: unknown[]; months: unknown[][] };
    sections(hits: unknown[], annual?: boolean): unknown[];
    highlights(hits: unknown[]): unknown[];
    themes(hits: unknown[]): unknown[];
  };
};
runtime.Astronomy = Astronomy;
const headers = {
  "Access-Control-Allow-Origin": "https://lillianaretana-tech.github.io",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Cache-Control": "no-store",
};
const json = (body: unknown, status = 200) => Response.json(body, { status, headers });

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method !== "POST") return json({ error: "Método no permitido" }, 405);
  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return json({ error: "Debes iniciar sesión" }, 401);
  const base = Deno.env.get("SUPABASE_URL");
  const apikey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!base || !apikey) return json({ error: "Servicio temporalmente no disponible" }, 503);

  try {
    const access = await fetch(base + "/rest/v1/rpc/astro_studio_access", {
      method: "POST",
      headers: { authorization, apikey, "Content-Type": "application/json" },
      body: "{}",
    });
    if (access.status === 401 || access.status === 403) return json({ error: "Debes iniciar sesión" }, 401);
    if (!access.ok) return json({ error: "No se pudo comprobar tu licencia" }, 503);
    if (!(await access.json()).licensed) return json({ error: "Se requiere una licencia vigente" }, 403);
    const profile = await fetch(base + "/rest/v1/astro_studio_agendas?select=birth_data&limit=1", {
      headers: { authorization, apikey },
    });
    if (!profile.ok) return json({ error: "No se pudo consultar tu agenda" }, 503);
    const birth = (await profile.json())[0]?.birth_data;
    if (!birth) return json({ error: "Completa los datos de nacimiento en Diseño" }, 404);

    const guide = runtime.YearGuide.generate(birth);
    return json({
      annual: runtime.YearGuide.sections(guide.annual, true),
      months: guide.months.map(hits => runtime.YearGuide.sections(hits)),
      dates: runtime.YearGuide.highlights(guide.annual),
      themes: runtime.YearGuide.themes(guide.annual),
    });
  } catch {
    return json({ error: "No se pudo generar la guía. Revisa tu fecha, hora y zona de nacimiento." }, 422);
  }
});
