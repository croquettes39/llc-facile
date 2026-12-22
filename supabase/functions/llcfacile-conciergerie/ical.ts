// Lecture des calendriers iCal (Airbnb, Booking, Sundarly, site privé…) et contrôle des adresses.
export type Ev = { uid: string; arrivee: string; depart: string; statut: "confirmee" | "bloque" };

// Seulement des sites publics en https (jamais d'adresse interne, d'IP ou de port particulier).
export function urlSure(t: string): string | null {
  try {
    const u = new URL(t), n = u.hostname.toLowerCase().replace(/\.$/, "");
    if (u.protocol !== "https:" || u.username || u.password || (u.port && u.port !== "443")) return null;
    if (!/^[a-z0-9.-]+\.[a-z][a-z0-9-]+$/.test(n) || /(^|\.)(localhost|local|internal|lan|home|arpa|test|invalid)$/.test(n)) return null;
    return u.href;
  } catch { return null; }
}
export const echapper = (t: string) => t.replace(/[\r\n]+/g, " ").replace(/([\\;,])/g, "\\$1");
const plus1 = (d: string) => new Date(Date.parse(d) + 86400e3).toISOString().slice(0, 10);
function jour(v: string): string | null {
  const m = v.match(/^(\d{4})(\d{2})(\d{2})/); if (!m) return null;
  const d = `${m[1]}-${m[2]}-${m[3]}`; const x = new Date(d); return !isNaN(+x) && x.toISOString().slice(0, 10) === d ? d : null;
}
export function analyser(t: string, source: string): Ev[] {
  const lignes = t.replace(/\r\n?/g, "\n").replace(/\n[ \t]/g, "").split("\n");
  const out = new Map<string, Ev>(); let e: Record<string, string> | null = null, dans = 0;
  for (const l of lignes) {
    if (/^BEGIN:VEVENT/i.test(l)) { e = {}; dans = 0; continue; }
    if (!e) continue;
    if (/^END:VEVENT/i.test(l)) {
      const a = jour(e.DTSTART ?? ""); let d = jour(e.DTEND ?? "") ?? (a ? plus1(a) : null);
      if (a && d && d <= a) d = plus1(a);
      if (a && d && (e.STATUS ?? "").toUpperCase() !== "CANCELLED" && out.size < 2000) {
        const uid = (e.UID || `${a}_${d}`).slice(0, 300);
        // Airbnb écrit « Not available » pour une date fermée à la main ; Booking l'écrit aussi pour ses vraies réservations.
        const bloque = source === "airbnb" ? !/reserved|réserv/i.test(e.SUMMARY ?? "") : source !== "booking" && /not available|unavailable|indisponible|blocked|bloqu/i.test(e.SUMMARY ?? "");
        out.set(uid, { uid, arrivee: a, depart: d, statut: bloque ? "bloque" : "confirmee" });
      }
      e = null; continue;
    }
    if (/^BEGIN:/i.test(l)) { dans++; continue; }
    if (/^END:/i.test(l)) { dans--; continue; }
    if (dans) continue;
    const i = l.indexOf(":"); if (i < 1) continue;
    const k = l.slice(0, i).split(";")[0].toUpperCase(); if (!(k in e)) e[k] = l.slice(i + 1).trim();
  }
  return [...out.values()];
}
