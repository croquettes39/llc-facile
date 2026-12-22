const U='https://gbdjiczesmhhsrqhvrgj.supabase.co/functions/v1/llcfacile-voyages'; let J='';
const a=async(action,d={},j=J)=>{const r=await fetch(U,{method:'POST',headers:{'content-type':'application/json','x-jeton':j},body:JSON.stringify({action,...d})});return [r.status,await r.json()]};
const ok=(n,c,x)=>console.log(c?'OK  ':'KO  ',n,c?'':JSON.stringify(x));
let r=await a('etat');ok('sans jeton refusé',r[0]===401,r); r=await a('connexion',{code:'VOYA-AAAA-AAAA-AAAA'});ok('mauvais code',r[0]===401,r);
r=await a('connexion',{code:process.env.CODE});ok('connexion',r[0]===200,r);J=r[1].jeton; r=await a('etat');ok('etat',r[0]===200&&r[1].compte.metier==='deux',r);
const E=async(type,data,x={})=>await a('enregistrer',{type,data,...x}); const j=(n)=>new Date(Date.now()+n*864e5).toISOString().slice(0,10);
r=await E('equipe',{nom:'Omar',telephone:'0600000000'});const g=r[1].id;ok('equipe',!!g,r); r=await E('vehicule',{nom:'Bus',places:6});const v=r[1].id;
r=await E('excursion',{nom:'Test',heure:'09:00',duree:8,places:6,adulte:300,enfant:150});const x=r[1].id;ok('excursion',!!x,r);
r=await E('depart',{excursion_id:x,jour:j(0),places:6,guide_id:g,vehicule_id:v});const d=r[1].id;ok('depart',!!d,r);
r=await E('depart',{excursion_id:x,jour:j(0),heure:'12:00',places:6,guide_id:g});ok('guide déjà pris',r[0]===409,r); r=await E('depart',{excursion_id:x,jour:j(1),places:6},{repeter:'jour',fois:3});ok('répété 3 fois',r[1].ids?.length===3,r);
const R={depart_id:d,client:'Laura',adultes:2,enfants:1,montant:750,paye:250,source:'viator',commission:25};
const p=await Promise.all([E('resa',{...R,adultes:4,enfants:0}),E('resa',{...R,adultes:4,enfants:0,client:'Marc'})]);ok('dernière place : un seul passe',p.filter(y=>y[0]===200).length===1&&p.filter(y=>y[0]===409).length===1,p); const rid=p.find(y=>y[0]===200)[1].id;
r=await E('resa',{...R,montant:'abc'});ok('montant faux refusé',r[0]===400,r); r=await E('dossier',{client:'Sara',destination:'Paris',prix:3900,etape:'confirme',paiements:[{jour:j(0),montant:1000,moyen:'carte'}],services:[{libelle:'Vol',cout:3000}]});ok('dossier',r[0]===200,r);
r=await a('acces_creer',{id:g});const l=r[1].lien;ok('lien guide',!!l,r); r=await a('employe_connexion',{lien:l});const K=r[1].jeton;ok('guide connecté',!!K,r);
r=await a('e_etat',{},K);const t=JSON.stringify(r[1]);ok('guide voit ses clients',r[1].departs?.length===1&&r[1].departs[0].clients[0].reste===500,r);ok('guide ne voit ni prix ni commission ni dossier',!/commission|montant|Sara|"prix|adulte"|viator/.test(t),t);
for(const q of ['etat','enregistrer','supprimer','reglages','envoyer_compta','acces_creer']){r=await a(q,{id:d,type:'equipe',data:{nom:'x'}},K);ok('guide bloqué : '+q,r[0]>=400,r)}
r=await a('e_encaisse',{id:rid},K);ok('encaisse',r[0]===200,r); r=await a('e_encaisse',{id:rid},K); const f=new FormData();f.append('action','e_souci');f.append('id',d);f.append('texte','Pneu');f.append('photo',new Blob([new Uint8Array([255,216,255,224,1,2,3])],{type:'image/jpeg'}),'p.jpg');
r=await fetch(U,{method:'POST',headers:{'x-jeton':K},body:f});ok('souci + photo',r.status===200,await r.text()); r=await a('e_fini',{id:d},K);ok('fini',r[0]===200,r);
r=await a('etat');const s=r[1].souci[0];ok('responsable voit tout',r[1].resa[0].encaisse?.montant===500&&s.photos===1&&!!r[1].depart.find(y=>y.id===d).fini_le&&r[1].equipe[0].vu_le,r); r=await a('photos',{id:s.id});ok('photo lisible',r[1].photos?.length===1&&(await fetch(r[1].photos[0])).status===200,r);
r=await a('recu',{id:rid});ok('reçu',r[0]===200,r); r=await a('e_encaisse',{id:rid,annuler:true},K);ok('plus annulable une fois reçu',r[0]===400,r); r=await a('envoyer_compta',{mois:j(0).slice(0,7)});ok('compta non reliée : message',r[0]===400&&/Reliez/.test(r[1].message),r);
r=await a('supprimer',{id:x});ok('excursion utilisée protégée',r[0]===400,r); r=await a('acces_couper',{id:g});r=await a('e_etat',{},K);ok('accès coupé',r[0]===401,r); r=await a('supprimer',{id:d});r=await a('etat');ok('départ supprimé avec ses clients',!r[1].resa.length&&!r[1].souci.length,r);
r=await a('admin_liste');ok('admin fermé',r[0]===401,r);
for(const u of ['voyages/','voyages/app.js?v=1','voyages/langues.js?v=1','voyages/mission','voyages/icon-192.png','admin/']){const q=await fetch('https://llcfacile.com/'+u);console.log(q.status,u,q.headers.get('x-robots-tag'),q.headers.get('content-type'))}
