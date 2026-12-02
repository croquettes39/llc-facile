// Formulaire « Devenir apporteur d'affaires » (llcfacile.com/devenir-apporteur).
// Enregistre la candidature dans llcfacile.candidatures, la pièce d'identité (recto, verso facultatif)
// dans le bucket privé llcfacile-documents sous candidatures/<id>/, et prévient NOTIFY_EMAIL.
// verify_jwt = false (formulaire public) ; pot de miel anti-robots + limite par IP.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import postgres from "npm:postgres@3.4.5";
import nodemailer from "npm:nodemailer@6.9.16";

const ORIGINS = ["https://llcfacile.com", "https://www.llcfacile.com", "https://llc-facile.vercel.app"];
const BUCKET = "llcfacile-documents";
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "application/pdf"];
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "application/pdf": "pdf" };
const FROM = Deno.env.get("SMTP_USER") ?? "contact@llcfacile.com";
const NOTIFY = Deno.env.get("NOTIFY_EMAIL") ?? "contact@llcfacile.com";
const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 1, prepare: false });

function cors(origin: string | null) {
  const ok = origin && (ORIGINS.includes(origin) || /^https:\/\/llc-facile-[a-z0-9-]+\.vercel\.app$/.test(origin) || origin.startsWith("http://localhost"));
  return {
    "Access-Control-Allow-Origin": ok ? origin! : ORIGINS[0],
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type",
    "Vary": "Origin",
  };
}
const txt = (v: FormDataEntryValue | null, max = 250) => (typeof v === "string" ? v.trim().slice(0, max) : "");

let transport: ReturnType<typeof nodemailer.createTransport> | null = null;
function mailer() {
  const pass = Deno.env.get("SMTP_PASS");
  if (!pass) return null;
  transport ??= nodemailer.createTransport({
    host: Deno.env.get("SMTP_HOST") ?? "mail.llcfacile.com",
    port: Number(Deno.env.get("SMTP_PORT") ?? 465),
    secure: true,
    auth: { user: FROM, pass },
  });
  return transport;
}

async function upload(path: string, f: File) {
  const r = await fetch(`${Deno.env.get("SUPABASE_URL")}/storage/v1/object/${BUCKET}/${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`, "Content-Type": f.type, "x-upsert": "true" },
    body: f.stream(),
    // @ts-ignore: duplex requis pour envoyer un flux
    duplex: "half",
  });
  return r.ok;
}

Deno.serve(async (req) => {
  const h = cors(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response(null, { headers: h });
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...h, "Content-Type": "application/json" } });
  if (req.method !== "POST") return json({ error: "method" }, 405);

  let f: FormData;
  try { f = await req.formData(); } catch { return json({ error: "format" }, 400); }
  if (txt(f.get("site_url"))) return json({ ok: true }); // pot de miel

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  if (ip) {
    const [{ n }] = await sql`select count(*)::int as n from llcfacile.candidatures where ip = ${ip} and created_at > now() - interval '1 hour'`;
    if (n >= 5) return json({ error: "trop" }, 429);
  }

  const requis = ["prenom", "nom", "date_naissance", "type_piece", "numero_piece", "adresse", "ville", "pays", "telephone", "email"];
  const manquants = requis.filter((k) => !txt(f.get(k)));
  if (manquants.length) return json({ error: "champs", champs: manquants }, 400);
  const email = txt(f.get("email"), 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "email", champs: ["email"] }, 400);
  if (txt(f.get("accepte_conditions")) !== "1") return json({ error: "conditions" }, 400);
  const dn = txt(f.get("date_naissance"), 10);

  const recto = f.get("piece_recto");
  const verso = f.get("piece_verso");
  if (!(recto instanceof File) || recto.size === 0) return json({ error: "champs", champs: ["piece_recto"] }, 400);
  for (const p of [recto, verso]) {
    if (p instanceof File && p.size > 0) {
      if (!TYPES.includes(p.type)) return json({ error: "fichier_type" }, 400);
      if (p.size > 10 * 1024 * 1024) return json({ error: "fichier_taille" }, 400);
    }
  }

  const id = crypto.randomUUID();
  const rectoPath = `candidatures/${id}/piece-identite-recto.${EXT[recto.type]}`;
  if (!(await upload(rectoPath, recto))) return json({ error: "upload" }, 500);
  let versoPath: string | null = null;
  if (verso instanceof File && verso.size > 0) {
    versoPath = `candidatures/${id}/piece-identite-verso.${EXT[verso.type]}`;
    if (!(await upload(versoPath, verso))) return json({ error: "upload" }, 500);
  }

  const row = {
    id, civilite: txt(f.get("civilite"), 10) || null, prenom: txt(f.get("prenom"), 100), nom: txt(f.get("nom"), 100),
    date_naissance: /^\d{4}-\d{2}-\d{2}$/.test(dn) ? dn : null, lieu_naissance: txt(f.get("lieu_naissance"), 120) || null,
    nationalite: txt(f.get("nationalite"), 80) || null, type_piece: txt(f.get("type_piece"), 40), numero_piece: txt(f.get("numero_piece"), 60),
    adresse: txt(f.get("adresse"), 250), code_postal: txt(f.get("code_postal"), 20) || null, ville: txt(f.get("ville"), 100), pays: txt(f.get("pays"), 80),
    telephone: txt(f.get("telephone"), 40), email, statut_juridique: txt(f.get("statut_juridique"), 120) || null, if_ice: txt(f.get("if_ice"), 60) || null,
    mode_paiement: txt(f.get("mode_paiement"), 40) || null, rib: txt(f.get("rib"), 80) || null,
    experience: txt(f.get("experience"), 1500) || null, disponibilite: txt(f.get("disponibilite"), 120) || null, message: txt(f.get("message"), 2000) || null,
    piece_recto_path: rectoPath, piece_verso_path: versoPath, accepte_conditions: true,
    ip, user_agent: req.headers.get("user-agent")?.slice(0, 300) ?? null,
  };
  try {
    await sql`insert into llcfacile.candidatures ${sql(row)}`;
  } catch (e) {
    console.error(e);
    return json({ error: "base" }, 500);
  }

  const m = mailer();
  if (m) {
    try {
      await m.sendMail({
        from: `"LLC Facile – site" <${FROM}>`, to: NOTIFY,
        subject: `🤝 Nouvelle candidature apporteur : ${row.prenom} ${row.nom}`,
        text: `Nouvelle candidature d'apporteur d'affaires sur llcfacile.com\n\nNom : ${row.civilite ?? ""} ${row.prenom} ${row.nom}\nTéléphone : ${row.telephone}\nE-mail : ${email}\nVille / pays : ${row.ville}, ${row.pays}\nPièce : ${row.type_piece} n° ${row.numero_piece}\nDisponibilité : ${row.disponibilite ?? "—"}\nExpérience : ${row.experience ?? "—"}\n\nÀ traiter dans l'admin : https://llcfacile.com/admin#candidatures`,
      });
    } catch (e) { console.error("e-mail interne", e); }
    try {
      await m.sendMail({
        from: `"LLC Facile" <${FROM}>`, to: email, replyTo: FROM,
        subject: "Votre candidature d'apporteur d'affaires LLC Facile",
        text: `Bonjour ${row.prenom},\n\nMerci, nous avons bien reçu votre candidature pour devenir apporteur d'affaires LLC Facile.\n\nNous la vérifions et revenons vers vous très vite sur WhatsApp avec votre contrat personnalisé. Dès la signature, vous recevrez votre code et votre mot de passe pour votre espace privé apporteur.\n\nÀ très vite,\nSandra Chiha\nSovereignlife Immo – LLC Facile\nWhatsApp +212 6 63 28 51 19 · contact@llcfacile.com`,
      });
    } catch (e) { console.error("e-mail candidat", e); }
  }

  return json({ ok: true });
});
