// Cron Vercel (vercel.json, tous les jours) : demande à Supabase d'envoyer les alertes d'échéances des LLC
// (un mois avant ; chaque échéance n'est envoyée qu'une fois). Voir supabase/functions/llcfacile-rappels.
export async function GET() {
  const r = await fetch('https://gbdjiczesmhhsrqhvrgj.supabase.co/functions/v1/llcfacile-rappels', { method: 'POST' });
  return new Response(await r.text(), { status: r.status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
}
