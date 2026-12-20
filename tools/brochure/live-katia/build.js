const pptxgen = require('pptxgenjs');
const React = require('react'); const RDS = require('react-dom/server');
const sharp = require('sharp');
const fa = require('react-icons/fa');
const { applyTheme } = require('/mnt/skills/public/pptx/scripts/apply_theme.js');
const IMG = '/home/claude/live/img/'; const CUT = require('path').join(__dirname, 'personnages-detoures') + '/';
const OUT = process.argv[2] || 'deck.pptx';
// Présentateur : PRESENTER=mehdi node build.js … (par défaut Ludovic). Le code et le lien de Katia ne changent pas.
const PR = process.env.PRESENTER === 'mehdi'
  ? { nom: 'Mehdi', img: 'mehdi-rond.png', tels: ['WhatsApp France +33 7 80 80 31 30'], telsDit: 'au +33 7 80 80 31 30', moi: '' }
  : { nom: 'Ludovic', img: 'ludovic-rond.png', tels: ['WhatsApp France +33 6 04 18 50 09', 'WhatsApp Maroc +212 6 38 45 79 88'], telsDit: 'au +33 6 04 18 50 09 ou au +212 6 38 45 79 88', moi: ', comme moi,' };

const THEME = { name: 'LLC Facile', headFontFace: 'Calibri', bodyFontFace: 'Calibri',
  colors: { dk1: '0B1A33', lt1: 'FFFFFF', dk2: '22314F', lt2: 'F4F2EE', accent1: 'D4A63A', accent2: '8A6514',
    accent3: '1F7A5A', accent4: 'B23A3A', accent5: '5B6B85', accent6: 'E9DFC6', hlink: '8A6514', folHlink: '5B6B85' } };
const NAVY='0B1A33', GOLD='D4A63A', DGOLD='8A6514', CREAM='F4F2EE', MUTED='5B6B85', SAND='E9DFC6';

async function icon(name, color, size=256) {
  const svg = RDS.renderToStaticMarkup(React.createElement(fa[name], { color: '#'+color, size: String(size) }));
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return 'image/png;base64,' + buf.toString('base64');
}

(async () => {
  const pres = new pptxgen(); pres.layout = 'LAYOUT_16x9';
  pres.theme = { headFontFace: 'Calibri', bodyFontFace: 'Calibri' };
  pres.title = 'Live Katia Médium × LLC Facile'; pres.author = 'LLC Facile';
  const C = pres.SchemeColor;
  // Noms uniques pour chaque objet (l'aperçu iPhone mélange les objets de même nom d'une slide à l'autre)
  let UID = 0; const _add = pres.addSlide.bind(pres);
  pres.addSlide = (o) => { const sl = _add(o);
    for (const m of ['addShape', 'addText', 'addImage']) { const f = sl[m].bind(sl);
      sl[m] = (a, opt) => { if (opt && !opt.placeholder) opt.objectName = (opt.objectName || m.slice(3)) + ' ' + (++UID); return f(a, opt); }; }
    return sl; };

  const footer = (dark) => [
    { text: { text: 'LLC Facile × Katia Médium', options: { x: 0.5, y: 5.22, w: 4, h: 0.28, fontSize: 10, color: dark ? 'C9CFDA' : MUTED, margin: 0 } } },
    { text: { text: 'Code partenaire : KATIA-JWJY', options: { x: 5.2, y: 5.22, w: 3.6, h: 0.28, fontSize: 10, bold: true, color: dark ? GOLD : DGOLD, align: 'right', margin: 0 } } },
  ];
  pres.defineSlideMaster({ title: 'LIGHT', background: { color: CREAM },
    objects: [
      { image: { path: IMG + 'sarah-rond.png', x: 8.95, y: 0.22, w: 0.78, h: 0.78 } },
      ...footer(false),
      { placeholder: { options: { name: 'title', type: 'title', x: 0.5, y: 0.3, w: 8.2, h: 0.75, fontSize: 28, bold: true, color: NAVY, align: 'left', valign: 'middle', margin: 0 }, text: '' } },
    ], slideNumber: { x: 9.2, y: 5.22, w: 0.4, h: 0.28, fontSize: 10, color: MUTED } });
  pres.defineSlideMaster({ title: 'DARK', background: { color: NAVY },
    objects: [
      { image: { path: IMG + 'sarah-rond.png', x: 8.95, y: 0.22, w: 0.78, h: 0.78 } },
      ...footer(true),
      { placeholder: { options: { name: 'title', type: 'title', x: 0.5, y: 0.3, w: 8.2, h: 0.75, fontSize: 28, bold: true, color: 'FFFFFF', align: 'left', valign: 'middle', margin: 0 }, text: '' } },
    ], slideNumber: { x: 9.2, y: 5.22, w: 0.4, h: 0.28, fontSize: 10, color: 'C9CFDA' } });
  pres.defineSlideMaster({ title: 'LIGHT2', background: { color: CREAM },
    objects: [ ...footer(false),
      { placeholder: { options: { name: 'title', type: 'title', x: 0.5, y: 0.3, w: 9.0, h: 0.75, fontSize: 28, bold: true, color: NAVY, align: 'left', valign: 'middle', margin: 0 }, text: '' } },
    ], slideNumber: { x: 9.2, y: 5.22, w: 0.4, h: 0.28, fontSize: 10, color: MUTED } });
  pres.defineSlideMaster({ title: 'COVER', background: { color: NAVY }, objects: [] });

  const T = (s, txt) => s.addText(txt, { placeholder: 'title' });
  const card = (s, x, y, w, h, fill, name, extra={}) => s.addShape(pres.shapes.ROUNDED_RECTANGLE,
    { x, y, w, h, fill: { color: fill }, line: { color: fill }, rectRadius: 0.12, objectName: name,
      shadow: { type: 'outer', color: '0B1A33', opacity: 0.12, blur: 6, offset: 2, angle: 90 }, ...extra });
  const circIcon = async (s, x, y, d, ic, bg, fg) => {
    s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: bg }, line: { color: bg } });
    s.addImage({ data: await icon(ic, fg), x: x + d*0.25, y: y + d*0.25, w: d*0.5, h: d*0.5 });
  };
  const txt = (s, text, o) => s.addText(text, { isTextBox: true, margin: 0, fontSize: 14, color: NAVY, valign: 'top', ...o });

  // ---------- 1. COVER
  pres.addSection({ title: 'Présentation' });
  let s = pres.addSlide({ masterName: 'COVER', sectionTitle: 'Présentation' });
  s.addImage({ path: IMG + PR.img, x: 6.0, y: 0.35, w: 4.2, h: 4.2, objectName: PR.nom });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 6.25, y: 4.68, w: 3.7, h: 0.6, fill: { color: 'FFFFFF' }, line: { color: GOLD, width: 1.5 }, rectRadius: 0.3 });
  txt(s, [{ text: 'Présenté par ' + PR.nom, options: { bold: true, fontSize: 15, color: NAVY, breakLine: true } }, { text: 'Manager · LLC Facile', options: { fontSize: 11, color: DGOLD } }],
    { x: 6.25, y: 4.68, w: 3.7, h: 0.6, align: 'center', valign: 'middle' });
  txt(s, 'EN DIRECT · KATIA MÉDIUM × LLC FACILE', { x: 0.6, y: 0.75, w: 5.4, h: 0.3, fontSize: 12, bold: true, color: GOLD, charSpacing: 2 });
  txt(s, 'Votre société à l’international, simplement', { x: 0.6, y: 1.1, w: 5.1, h: 1.65, fontSize: 34, bold: true, color: 'FFFFFF', fontFace: 'Calibri', valign: 'top' });
  txt(s, 'LLC américaine · Société au Royaume-Uni · Boutique en ligne visible par l’IA', { x: 0.6, y: 2.8, w: 5.2, h: 0.62, fontSize: 15, color: 'D7DCE6' });
  txt(s, 'France · Belgique · Suisse · Maroc', { x: 0.6, y: 3.45, w: 5.2, h: 0.32, fontSize: 14, bold: true, color: GOLD });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y: 3.9, w: 3.3, h: 0.55, fill: { color: GOLD }, line: { color: GOLD }, rectRadius: 0.27 });
  txt(s, 'Code partenaire : KATIA-JWJY', { x: 0.6, y: 3.9, w: 3.3, h: 0.55, fontSize: 15, bold: true, color: NAVY, align: 'center', valign: 'middle' });
  txt(s, 'llcfacile.com', { x: 0.6, y: 4.75, w: 3, h: 0.3, fontSize: 12, color: 'C9CFDA' });
  s.addNotes("Bonsoir à tous et bienvenue ! Je suis " + PR.nom + ", manager chez LLC Facile, et je suis ravi d'être avec Katia ce soir. Que vous soyez en France, en Belgique, en Suisse ou au Maroc, cette soirée est pour vous. Ce soir, on vous explique pas à pas comment créer votre société à l'international : la LLC américaine, la société au Royaume-Uni, et comment vendre en ligne sans stock. Gardez bien le code KATIA-JWJY : c'est lui qui vous donne accès aux offres ce soir.");

  // ---------- 2. QUI SOMMES-NOUS
  s = pres.addSlide({ masterName: 'LIGHT2', sectionTitle: 'Présentation' });
  T(s, 'LLC Facile, qui sommes-nous ?');
  s.addImage({ path: IMG + 'equipe.jpg', x: 0.5, y: 1.2, w: 3.8, h: 3.8, objectName: 'Équipe LLC Facile', rounding: false,
    shadow: { type: 'outer', color: '0B1A33', opacity: 0.2, blur: 6, offset: 2, angle: 90 } });
  const who = [
    ['FaUsers', 'Entrepreneurs suisses, managers français', 'Fondée et dirigée par des entrepreneurs suisses, avec des managers français à vos côtés.'],
    ['FaBalanceScale', 'Une équipe complète', 'Direction, juriste, comptable et conseillers.'],
    ['FaLaptop', '100 % à distance, en français', 'Et en darija pour nos clients au Maroc.'],
    ['FaHandsHelping', '6 mois d’accompagnement', 'On reste à vos côtés après la création.'],
  ];
  for (let i = 0; i < who.length; i++) {
    const y = 1.25 + i * 0.95;
    await circIcon(s, 4.65, y, 0.62, who[i][0], NAVY, GOLD);
    txt(s, who[i][1], { x: 5.45, y: y - 0.02, w: 4.1, h: 0.34, fontSize: 16, bold: true });
    txt(s, who[i][2], { x: 5.45, y: y + 0.32, w: 4.1, h: 0.3, fontSize: 13, color: MUTED });
  }
  s.addNotes("LLC Facile, c'est une équipe fondée et dirigée par des entrepreneurs suisses, avec des managers français" + PR.moi + " à vos côtés. On a un juriste et un comptable dans l'équipe, des conseillers sur WhatsApp, et on vous accompagne 6 mois après la création. Tout se fait à distance, en français.");


  // ===== Slides avec personnage : image en fond, texte sur le panneau bleu à droite
  const PROFILS = {
    'consultante2': [393, 598, 'Consultante, coach', 1, { x: -0.3, flip: true }],
    'consultante-fauteuil': [985, 1523, 'Consultante, coach', 0, { h: 5.0, x: 0.75 }],
    'chantier': [1147, 1080, 'BTP, ingénieur', 0],
    'riad': [335, 662, 'Hôtellerie, riads', 1],
    'france': [1041, 1044, 'Chef d’entreprise', 0],
    'import': [431, 668, 'Import-export, logistique', 1],
    'femme-bureau': [799, 874, 'Formatrice, conseil', 0, { x: 1.4 }],
    'tourisme': [766, 1076, 'Guide, excursions', 0],
    'tech': [1536, 1080, 'Développeur, freelance', 0],
    'ecommerce2': [461, 655, 'Commerçante, e-commerce', 1, { x: 2.0 }],
    'cheffe': [746, 992, 'Restauration, terroir', 0, { x: 1.6 }],
    'artisan2': [512, 710, 'Artisan, décoration', 1],
    'createur': [478, 366, 'Créateur de contenu', 1],
    'retraites': [635, 482, 'Retraités, nouveau projet', 1],
    'voyage': [1110, 1069, 'Expatriée, nomade', 0],
    'juriste': [1199, 1308, 'Juriste, conseil', 0],
    'bureau3': [1234, 1191, 'Profession libérale', 1, { h: 5.0, x: -0.48 }],
    'tablette': [1112, 1199, 'E-commerce, gérante', 0],
    'presente': [1361, 1075, 'Conseillère commerciale', 0],
    'artisan': [1095, 1008, 'Artisan, décoration', 0] };
  const pill = (sl, x, y, w, h, t, fill, col, fs) => {
    sl.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: fill }, line: { color: fill }, rectRadius: h / 2 });
    txt(sl, t, { x, y, w, h, fontSize: fs || 12, bold: true, color: col, align: 'center', valign: 'middle' });
  };
  let NUM = 2;
  const X = 4.95, W = 4.45;
  const P = (img, title, section) => {
    if (section) pres.addSection({ title: section });
    const sl = pres.addSlide({ masterName: 'COVER', sectionTitle: section || CUR });
    if (section) CUR = section;
    NUM++;
    const [pw, ph, metier, alignR, opt = {}] = PROFILS[img];
    sl.addShape(pres.shapes.OVAL, { x: 0.3, y: 0.95, w: 4.0, h: 4.0, fill: { color: '17284A' }, line: { color: GOLD, width: 2 } });
    let w = pw / ph > 1.3 ? 4.75 : 4.4, h = w * ph / pw; if (h > 4.75) { h = 4.75; w = h * pw / ph; }
    if (opt.h) { h = opt.h; w = h * pw / ph; }
    // opt.x : décale le personnage pour que les bords coupés du détourage passent sous le panneau bleu ou hors de la slide
    const ix = opt.x !== undefined ? opt.x : (alignR ? 4.85 - w : Math.max(0.02, 2.3 - w / 2));
    sl.addImage({ path: CUT + img + '.png', x: ix, y: 5.625 - h, w, h, flipH: !!opt.flip, objectName: 'Personnage ' + metier });
    pill(sl, 0.35, 0.3, Math.max(2.2, metier.length * 0.12 + 0.5), 0.42, metier, GOLD, NAVY, 13);
    sl.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 4.65, y: 0.22, w: 5.13, h: 5.18, fill: { color: '132447' }, line: { color: GOLD, width: 1 }, rectRadius: 0.15 });
    txt(sl, title, { x: X, y: 0.38, w: W, h: 0.8, fontSize: 21, bold: true, color: 'FFFFFF', valign: 'middle' });
    txt(sl, 'Code partenaire : KATIA-JWJY', { x: X, y: 5.02, w: 3, h: 0.25, fontSize: 9, bold: true, color: GOLD });
    txt(sl, String(NUM), { x: X + W - 0.5, y: 5.02, w: 0.5, h: 0.25, fontSize: 9, color: 'C9CFDA', align: 'right' });
    return sl;
  };
  let CUR = 'La LLC';
  const rows = async (sl, items, y0, gap, o = {}) => {
    const d = o.d || 0.42;
    for (let i = 0; i < items.length; i++) {
      const y = y0 + i * gap, it = items[i];
      await circIcon(sl, X, y, d, it[0], GOLD, NAVY);
      if (it[2]) {
        txt(sl, it[1], { x: X + d + 0.15, y: y - 0.04, w: W - d - 0.15, h: 0.3, fontSize: o.t || 13, bold: true, color: 'FFFFFF' });
        txt(sl, it[2], { x: X + d + 0.15, y: y + 0.25, w: W - d - 0.15, h: gap - 0.3, fontSize: o.s || 11, color: 'D7DCE6' });
      } else txt(sl, it[1], { x: X + d + 0.15, y, w: W - d - 0.15, h: d, fontSize: o.t || 13, bold: true, color: 'FFFFFF', valign: 'middle' });
    }
  };
  const box = (sl, x, y, w, h, fill) => sl.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: fill }, line: { color: fill }, rectRadius: 0.1 });


  // ===== Slides de démonstration : personnage plus petit à gauche, écrans en grand
  const D = (img, title) => {
    const sl = pres.addSlide({ masterName: 'COVER', sectionTitle: CUR }); NUM++;
    const [pw, ph, metier] = PROFILS[img];
    sl.addShape(pres.shapes.OVAL, { x: 0.25, y: 1.55, w: 3.0, h: 3.0, fill: { color: '17284A' }, line: { color: GOLD, width: 2 } });
    let w = 3.3, h = w * ph / pw; if (h > 3.9) { h = 3.9; w = h * pw / ph; }
    sl.addImage({ path: CUT + img + '.png', x: Math.max(0.02, 1.75 - w / 2), y: 5.625 - h, w, h, objectName: 'Personnage ' + metier });
    pill(sl, 0.3, 0.3, Math.max(2.2, metier.length * 0.12 + 0.5), 0.42, metier, GOLD, NAVY, 13);
    txt(sl, title, { x: 3.6, y: 0.22, w: 6.0, h: 0.6, fontSize: 22, bold: true, color: 'FFFFFF', valign: 'middle' });
    txt(sl, 'Code partenaire : KATIA-JWJY', { x: 3.6, y: 5.3, w: 3, h: 0.22, fontSize: 9, bold: true, color: GOLD });
    txt(sl, String(NUM), { x: 9.1, y: 5.3, w: 0.5, h: 0.22, fontSize: 9, color: 'C9CFDA', align: 'right' });
    return sl;
  };
  const feat = async (sl, items, x0, y0) => {
    for (let i = 0; i < items.length; i++) { const x = x0 + (i % 2) * 3.0, y = y0 + Math.floor(i / 2) * 0.62;
      await circIcon(sl, x, y, 0.4, items[i][0], GOLD, NAVY);
      txt(sl, items[i][1], { x: x + 0.5, y: y - 0.05, w: 2.45, h: 0.5, fontSize: 11, bold: true, color: 'FFFFFF', valign: 'middle' }); }
  };

  // 3. LLC
  s = P('juriste', 'Une LLC, c’est quoi ?', 'La LLC');
  box(s, X, 1.25, W, 0.95, GOLD);
  txt(s, 'Une LLC, c’est comme une SARL : ça s’appelle juste LLC aux États-Unis.', { x: X + 0.2, y: 1.25, w: W - 0.4, h: 0.95, fontSize: 15, bold: true, color: NAVY, valign: 'middle' });
  await rows(s, [['FaFlagUsa', 'Wyoming ou Nouveau-Mexique', 'Deux États simples. Au Nouveau-Mexique, pas de rapport annuel.'],
    ['FaUserShield', 'Anonyme vis-à-vis du public', 'Votre nom n’est pas sur le registre public (l’IRS, la banque et Stripe vous connaissent).'],
    ['FaPassport', 'Créée à distance', 'Pas de visa, pas de voyage : une pièce d’identité suffit.']], 2.45, 0.85);
  s.addNotes("Une LLC, c'est tout simplement l'équivalent d'une SARL, mais aux États-Unis. On la crée au Wyoming ou au Nouveau-Mexique. Elle est anonyme vis-à-vis du public : votre nom n'est pas sur le registre. Et vous n'avez pas besoin de vous déplacer.");

  // 4. INCLUS
  s = P('chantier', 'Tout ce qui est inclus');
  await rows(s, [['FaPhone', 'Numéro de téléphone américain'], ['FaMapMarkerAlt', 'Domiciliation au Wyoming 12 mois'], ['FaIdCard', 'EIN : numéro fiscal américain'],
    ['FaUniversity', '2 ou 3 comptes bancaires pro US au choix'], ['FaCreditCard', 'Stripe, PayPal et Payoneer'], ['FaHandsHelping', '6 mois d’accompagnement WhatsApp']], 1.3, 0.58);
  txt(s, 'Comptes : Mercury, Wise, Airwallex, soumis à l’acceptation de chaque banque.', { x: X, y: 4.72, w: W, h: 0.25, fontSize: 9, italic: true, color: 'A9B2C3' });
  s.addNotes("Dans toutes nos formules : un numéro américain, la domiciliation 12 mois, l'EIN, l'ouverture de 2 ou 3 comptes bancaires pro américains, Stripe, PayPal et Payoneer, et 6 mois d'accompagnement.");

  // 5. PAYS
  s = P('riad', 'Les avantages selon votre pays');
  const pays = [['France', 'Vendre partout dans le monde, encaisser en dollars. Et la facture électronique ? On en parle juste après.'], ['Belgique', 'Encaisser en dollars ou en euros, tout à distance. Facture électronique : bonne nouvelle aussi.'],
    ['Suisse', 'Fondée par des entrepreneurs suisses. Dès 479 CHF.'], ['Maroc', 'Stripe et PayPal enfin accessibles, conseiller en darija, fournisseurs marocains.']];
  for (let i = 0; i < 4; i++) { const y = 1.3 + i * 0.9;
    pill(s, X, y, 1.15, 0.34, pays[i][0], GOLD, NAVY, 12);
    txt(s, pays[i][1], { x: X + 1.3, y: y - 0.06, w: W - 1.3, h: 0.75, fontSize: 12, color: 'FFFFFF' }); }
  s.addNotes("Selon où vous vivez, la LLC vous ouvre des portes différentes. France et Belgique : vendre à l'international, encaisser en dollars, et une très bonne nouvelle sur la facture électronique, je vous en parle tout de suite. Suisse : on est des entrepreneurs suisses, les prix sont aussi en francs. Maroc : c'est souvent la seule façon d'avoir Stripe et PayPal, et on a des fournisseurs marocains.");

  // 5 bis. FACTURE ELECTRONIQUE (France, Belgique)
  s = P('consultante-fauteuil', 'Facture électronique : votre LLC n’est pas concernée');
  box(s, X, 1.25, W, 0.95, GOLD);
  txt(s, 'Une LLC américaine sans établissement ni numéro de TVA en France ou en Belgique n’a pas l’obligation de la facture électronique.',
    { x: X + 0.18, y: 1.25, w: W - 0.36, h: 0.95, fontSize: 13, bold: true, color: NAVY, valign: 'middle' });
  await rows(s, [['FaFileInvoice', 'France', 'Réception obligatoire depuis le 1er sept. 2026, émission au 1er sept. 2027 pour les PME et TPE.'],
    ['FaFileInvoice', 'Belgique', 'Obligatoire depuis le 1er janvier 2026 pour les entreprises établies en Belgique.'],
    ['FaSmile', 'Pour vous : plus simple', 'Pas de plateforme imposée ni d’abonnement en plus : vous facturez vos clients du monde entier.']], 2.4, 0.72);
  txt(s, 'Condition : la LLC n’est pas dirigée depuis la France ou la Belgique. Notre équipe vérifie votre cas.', { x: X, y: 4.6, w: W, h: 0.35, fontSize: 9, italic: true, color: 'A9B2C3' });
  s.addNotes("Une bonne nouvelle pour nos amis français et belges. En France, la facture électronique devient obligatoire : la réception depuis septembre 2026, l'émission en septembre 2027 pour les PME et les TPE. En Belgique, c'est déjà obligatoire depuis janvier 2026. Mais une LLC américaine, sans établissement ni numéro de TVA en France ou en Belgique, n'a pas cette obligation. Pas de plateforme imposée, pas d'abonnement en plus : vous facturez librement vos clients, partout dans le monde. La seule condition, c'est que la société ne soit pas dirigée depuis la France ou la Belgique, et notre équipe vérifie ça avec vous.");

  // 6. IMPOTS
  s = P('france', 'Et les impôts, concrètement ?');
  txt(s, 'LLC (Wyoming / Nouveau-Mexique)', { x: X, y: 1.25, w: W, h: 0.3, fontSize: 13, bold: true, color: GOLD });
  await rows(s, [['FaCheck', '0 % d’impôt d’État sur les bénéfices'], ['FaCheck', 'Aucun salarié ni bureau sur place']], 1.6, 0.45, { d: 0.32, t: 12 });
  txt(s, 'Ltd au Royaume-Uni', { x: X, y: 2.6, w: W, h: 0.3, fontSize: 13, bold: true, color: GOLD });
  await rows(s, [['FaCheck', 'Impôt UK : 19 % jusqu’à 50 000 £'], ['FaCheck', 'Aucun salarié ni bureau sur place']], 2.95, 0.45, { d: 0.32, t: 12 });
  box(s, X, 4.05, W, 0.8, GOLD);
  txt(s, 'À retenir : les impôts se paient là où vous vivez. Notre comptable vous oriente.', { x: X + 0.18, y: 4.05, w: W - 0.36, h: 0.8, fontSize: 12, bold: true, color: NAVY, valign: 'middle' });
  s.addNotes("Question qu'on nous pose tout le temps. Au Wyoming et au Nouveau-Mexique, il n'y a pas d'impôt d'État sur les bénéfices, et vous n'avez besoin d'aucun salarié ni bureau sur place. Mais on reste honnêtes : vous déclarez vos revenus dans votre pays de résidence. La Ltd britannique, elle, paie 19 % d'impôt au Royaume-Uni. Notre comptable vous oriente pour votre cas.");

  // 7. UK
  s = P('import', 'Aussi : votre société au Royaume-Uni');
  txt(s, [{ text: '349 €', options: { fontSize: 40, bold: true, color: GOLD } }, { text: '  tout compris, frais officiels inclus', options: { fontSize: 12, color: 'D7DCE6' } }], { x: X, y: 1.2, w: W, h: 0.75, valign: 'middle' });
  await rows(s, [['FaLandmark', 'Créée à distance par un prestataire agréé'], ['FaMapMarkerAlt', 'Adresse officielle à Londres'], ['FaHandsHelping', '6 mois d’accompagnement inclus'], ['FaWhatsapp', 'Commande sur WhatsApp']], 2.2, 0.62);
  s.addNotes("On propose aussi la société au Royaume-Uni, une Ltd, à 349 euros tout compris, avec les frais officiels. Création à distance, adresse à Londres, 6 mois d'accompagnement. La commande se fait sur WhatsApp.");

  // 8. MA COMPTA
  s = P('bureau3', 'Offert : l’application comptable, 12 mois');
  pill(s, X, 1.3, W, 0.42, 'Gratuite 12 mois · commandes jusqu’au 9 mars 2027', GOLD, NAVY, 12);
  await rows(s, [['FaCamera', 'Factures en photo, recettes et dépenses'], ['FaLink', 'Stripe, PayPal, Wise, Mercury connectés'], ['FaFileExport', 'Export pour le comptable en un clic'], ['FaMobileAlt', 'Sur téléphone et ordinateur']], 2.0, 0.68);
  s.addNotes("Gros cadeau : notre application de comptabilité Ma compta est 100 % gratuite pendant 12 mois pour toute société commandée jusqu'au 9 mars 2027. Vous prenez vos factures en photo, vos comptes se connectent, et vous envoyez tout à votre comptable en un clic.");


  // 8b. DEMO MA COMPTA
  s = D('bureau3', 'Ma compta : voici ce que vous voyez');
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 3.55, y: 0.95, w: 4.3, h: 2.75, fill: { color: '2A3B5E' }, line: { color: GOLD, width: 1 }, rectRadius: 0.08 });
  s.addImage({ path: IMG + 'pc.jpg', x: 3.62, y: 1.02, w: 4.16, h: 2.6, objectName: 'Ma compta sur ordinateur' });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 8.1, y: 0.9, w: 1.42, h: 2.95, fill: { color: '05080F' }, line: { color: GOLD, width: 1 }, rectRadius: 0.18 });
  s.addImage({ path: IMG + 'mobile-operations.jpg', x: 8.16, y: 0.98, w: 1.3, h: 2.8, objectName: 'Ma compta sur téléphone' });
  await feat(s, [['FaChartBar', 'Recettes, dépenses et résultat d’un coup d’œil'], ['FaCalendarAlt', 'Graphique mois par mois'],
    ['FaCamera', 'Chaque opération avec sa facture en photo'], ['FaMobileAlt', 'Sur téléphone : une dépense ajoutée en quelques secondes']], 3.6, 3.95);
  txt(s, 'Exemple avec des chiffres fictifs.', { x: 3.6, y: 3.72, w: 4, h: 0.2, fontSize: 8, italic: true, color: 'A9B2C3' });
  s.addNotes("Voici à quoi ressemble l'application. Sur l'ordinateur, le tableau de bord : vos recettes, vos dépenses et votre résultat, le graphique mois par mois, et ce qu'il reste à faire. Sur le téléphone, toutes vos opérations avec leur facture. Vous prenez votre ticket en photo, c'est classé. Et à la fin de l'année, vous envoyez tout à votre comptable en un clic. C'est offert 12 mois.");

  // 9. BUSINESS
  s = P('tourisme', 'Faire du business partout dans le monde', 'Vendre en ligne');
  await rows(s, [['FaGlobeAmericas', 'Clients du monde entier', 'Amazon US, marketplaces, clients américains et européens.'],
    ['FaDollarSign', 'Encaissez en dollars et en euros', 'Cartes du monde entier avec Stripe et PayPal, au nom de votre LLC.'],
    ['FaStore', 'Une boutique ouverte jour et nuit', 'Vous vendez même quand vous dormez.']], 1.35, 1.05, { d: 0.5, t: 14, s: 12 });
  s.addNotes("Deuxième partie : avec votre société, vous pouvez vendre partout. Tourisme, artisanat, services, produits : clients américains, européens, Amazon US. Vous encaissez en dollars et en euros, et votre boutique en ligne vend 24 heures sur 24.");

  // 10. IA
  s = P('tech', 'Demain, c’est l’IA qui recommande les sites');
  await rows(s, [['FaSearch', 'On cherche de plus en plus avec ChatGPT, Gemini ou Claude'], ['FaCode', 'Nos sites sont construits pour être compris par l’IA'],
    ['FaSitemap', 'Contenu clair, données structurées, fichier pour les IA'], ['FaRocket', 'Une longueur d’avance : plus de chances d’être proposé']], 1.3, 0.85, { t: 13 });
  s.addNotes("Le monde change : de plus en plus de gens ne cherchent plus sur Google, ils demandent à une IA comme ChatGPT. Nous avons pris de l'avance : nos sites sont construits pour que l'IA les comprenne et puisse les proposer. Vous avez plus de chances d'être proposé.");

  // 11. SHOPIFY
  s = P('tablette', 'Shopify, c’est quoi ?');
  txt(s, 'L’une des plateformes de boutique en ligne les plus utilisées au monde : votre magasin sur internet, sans coder.', { x: X, y: 1.25, w: W, h: 0.8, fontSize: 13, color: 'FFFFFF' });
  await rows(s, [['FaShoppingCart', 'Boutique clé en main, ordinateur et téléphone'], ['FaCreditCard', 'Paiements, commandes et suivi au même endroit'], ['FaTools', 'Nous la créons et la relions aux fournisseurs']], 2.3, 0.7);
  txt(s, 'Inclus dans Ultimate Launch et Premium.', { x: X, y: 4.55, w: W, h: 0.3, fontSize: 11, italic: true, color: GOLD });
  s.addNotes("Shopify, c'est une plateforme qui vous permet d'avoir votre magasin sur internet sans savoir coder. Vos paiements, vos commandes, tout est au même endroit. Nous, on vous la crée, on la configure et on la branche directement sur les fournisseurs.");


  // 11b. DEMO BOUTIQUE
  s = D('tablette', 'Votre boutique en ligne, partout');
  s.addImage({ path: IMG + 'boutique.png', x: 4.0, y: 0.9, w: 5.1, h: 3.16, objectName: 'Boutique sur ordinateur et téléphone' });
  await feat(s, [['FaDesktop', 'Votre site de vente sur ordinateur'], ['FaMobileAlt', 'Sur téléphone, comme une vraie application'],
    ['FaLock', 'Paiement sécurisé par carte, Stripe et PayPal'], ['FaTruck', 'Commande transmise au fournisseur, qui livre']], 3.6, 4.15);
  s.addNotes("Et voici la boutique. Sur l'ordinateur, votre site de vente avec vos produits. Sur le téléphone, vos clients l'utilisent comme une vraie application. Ils paient par carte, avec Stripe ou PayPal. La commande part chez le fournisseur, qui livre votre client. Vous, vous suivez vos ventes depuis votre téléphone. C'est un exemple de boutique, la vôtre sera à votre nom.");

  // 12. DROPSHIPPING
  s = P('cheffe', 'Vendre sans stock : comment ça marche');
  const st = ['Le client commande et paie sur votre boutique', 'Le fournisseur reçoit sa part : produit + envoi', 'Il livre votre client : le reste est pour vous'];
  for (let i = 0; i < 3; i++) { const y = 1.3 + i * 0.6;
    s.addShape(pres.shapes.OVAL, { x: X, y, w: 0.4, h: 0.4, fill: { color: GOLD }, line: { color: GOLD } });
    txt(s, String(i + 1), { x: X, y, w: 0.4, h: 0.4, fontSize: 14, bold: true, color: NAVY, align: 'center', valign: 'middle' });
    txt(s, st[i], { x: X + 0.55, y, w: W - 0.55, h: 0.4, fontSize: 12, bold: true, color: 'FFFFFF', valign: 'middle' }); }
  box(s, X, 3.2, W, 0.85, '17284A');
  txt(s, [{ text: 'Exemple : ', options: { bold: true, color: GOLD } }, { text: 'vendu 49 €, produit + envoi 20 €, il vous reste 29 € (avant publicité et frais).', options: { color: 'FFFFFF' } }], { x: X + 0.15, y: 3.2, w: W - 0.3, h: 0.85, fontSize: 12, valign: 'middle' });
  ['Pas de stock', 'Pas de colis', 'Pas d’entrepôt'].forEach((t, i) => pill(s, X + i * 1.5, 4.25, 1.4, 0.36, '✓ ' + t, SAND, DGOLD, 11));
  s.addNotes("Le principe est simple. Votre client commande et paie sur votre boutique. Une partie de l'argent part automatiquement chez le fournisseur pour le produit et l'envoi. Le fournisseur livre votre client. Et tout ce qui reste, c'est pour vous. Les ventes dépendent bien sûr des produits et de votre publicité.");

  // 13. PRODUITS
  s = P('artisan', 'Produits gagnants, fournisseurs sérieux');
  const prods = [['p01', 'Bague connectée'], ['p02', 'Masque LED'], ['p04', 'Pistolet massage'], ['p08', 'Mini projecteur'], ['p09', 'Blender portable'], ['p12', 'Diffuseur flamme']];
  for (let i = 0; i < 6; i++) { const c = i % 3, r = Math.floor(i / 3), x = X + 0.05 + c * 1.5, y = 1.32 + r * 1.38;
    s.addImage({ path: IMG + prods[i][0] + '.jpg', x, y, w: 1.08, h: 1.08 });
    txt(s, prods[i][1], { x: x - 0.13, y: y + 1.09, w: 1.35, h: 0.22, fontSize: 9, bold: true, color: 'FFFFFF', align: 'center' }); }
  txt(s, [{ text: '30 produits tendance prêts à installer. ', options: { bold: true, color: GOLD } }, { text: 'Des fournisseurs qui ont pignon sur rue : France, Belgique, Suisse, et des fournisseurs marocains pour le Maroc.', options: { color: 'FFFFFF' } }],
    { x: X, y: 4.15, w: W, h: 0.8, fontSize: 11 });
  s.addNotes("On ne vous laisse pas chercher seuls. On a déjà sélectionné des produits qui fonctionnent très bien dans toutes sortes de rubriques, et on a le réseau de fournisseurs qui ont pignon sur rue : pour la France, la Belgique, la Suisse, et des fournisseurs marocains pour le Maroc. Vous, vous vendez.");

  // 14. OFFRES
  // QUESTIONS-RÉPONSES (avant les tarifs)
  const qr = (sl, items) => { for (let i = 0; i < items.length; i++) { const y = 1.3 + i * 1.18;
    txt(sl, items[i][0], { x: X, y, w: W, h: 0.32, fontSize: 13, bold: true, color: GOLD });
    txt(sl, items[i][1], { x: X, y: y + 0.34, w: W, h: 0.78, fontSize: 11, color: 'FFFFFF' }); } };
  s = P('ecommerce2', 'Vos questions, nos réponses (1/2)');
  qr(s, [['C’est légal ?', 'Oui. C’est une vraie société, enregistrée officiellement aux États-Unis. Vous déclarez vos revenus dans votre pays (au Maroc : règles de l’Office des Changes, on vous explique).'],
    ['Faut-il aller aux États-Unis ?', 'Non. Tout se fait à distance, en français : une pièce d’identité suffit. Pas de visa, pas de voyage.'],
    ['Et les impôts ?', '0 impôt d’État sur les bénéfices au Wyoming et au Nouveau-Mexique. Vous déclarez vos revenus là où vous vivez, et notre comptable vous oriente.']]);
  s.addNotes("Avant de passer aux tarifs, les questions qu'on nous pose le plus souvent. Est-ce que c'est légal ? Oui, c'est une vraie société enregistrée aux États-Unis, et vous déclarez vos revenus dans votre pays. Pour nos amis au Maroc, il y a les règles de l'Office des Changes, et on vous les explique. Faut-il aller aux États-Unis ? Non, tout se fait à distance. Et les impôts : zéro impôt d'État au Wyoming et au Nouveau-Mexique, vous déclarez vos revenus là où vous vivez, et notre comptable vous oriente.");
  s = P('femme-bureau', 'Vos questions, nos réponses (2/2)');
  qr(s, [['Mon nom sera-t-il public ?', 'Non : la LLC est anonyme vis-à-vis du public. Seuls l’IRS, la banque et Stripe connaissent votre identité.'],
    ['Et la banque, Stripe, PayPal ?', 'Ouverture de 2 ou 3 comptes bancaires pro US au choix (Mercury, Wise, Airwallex), Stripe, PayPal et Payoneer. Soumis à l’acceptation de chaque banque.'],
    ['Et après la création ?', '6 mois d’accompagnement sur WhatsApp. Ensuite, la maintenance (290 € par an) garde votre société en règle.']]);
  s.addNotes("Votre nom sera-t-il public ? Non, la LLC est anonyme vis-à-vis du public : seuls l'IRS, la banque et Stripe connaissent votre identité. La banque : on ouvre 2 ou 3 comptes pro américains au choix, et on branche Stripe, PayPal et Payoneer. Et après la création, on reste avec vous 6 mois sur WhatsApp. Ensuite, la maintenance à 290 euros par an garde votre société en règle. 2027 commence dans quelques jours : c'est le bon moment pour lancer votre projet à l'international. Voyons maintenant les offres.");

  // ---------- 16. QUESTIONS
  s = pres.addSlide({ masterName: 'COVER', sectionTitle: CUR }); NUM++;
  s.addImage({ path: IMG + PR.img, x: 6.0, y: 0.35, w: 4.2, h: 4.2, objectName: PR.nom });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 6.45, y: 4.68, w: 3.3, h: 0.5, fill: { color: 'FFFFFF' }, line: { color: GOLD, width: 1.5 }, rectRadius: 0.25 });
  txt(s, PR.nom + ' vous répond', { x: 6.45, y: 4.68, w: 3.3, h: 0.5, fontSize: 15, bold: true, color: NAVY, align: 'center', valign: 'middle' });
  txt(s, 'Vos questions ?', { x: 0.6, y: 0.8, w: 5.3, h: 1.0, fontSize: 44, bold: true, color: 'FFFFFF' });
  txt(s, 'On répond à tout, en direct.', { x: 0.6, y: 1.8, w: 5.3, h: 0.45, fontSize: 18, color: GOLD });
  const rec = [['FaCalendarAlt', 'Offre Nouveau-Mexique : jusqu’au 31 décembre'], ['FaGift', 'Ma compta offerte 12 mois : jusqu’au 9 mars 2027'], ['FaTag', 'Votre code : KATIA-JWJY']];
  for (let i = 0; i < 3; i++) {
    const y = 2.6 + i * 0.7;
    await circIcon(s, 0.6, y, 0.5, rec[i][0], GOLD, NAVY);
    txt(s, rec[i][1], { x: 1.3, y, w: 4.6, h: 0.5, fontSize: 15, bold: true, color: 'FFFFFF', valign: 'middle' });
  }
  s.addNotes("Avant de vous présenter les tarifs, c'est à vous ! France, Belgique, Suisse, Maroc : posez toutes vos questions dans le chat, je réponds à tout. Rappel : l'offre Nouveau-Mexique s'arrête le 31 décembre, Ma compta est offerte pour toute commande jusqu'au 9 mars, et n'oubliez pas le code KATIA-JWJY.");


  s = P('presente', 'Nos offres (Wyoming)', 'Offres et commande');
  const of = [['Ultimate', '499 €', 'La société + tout ce qui est inclus', false], ['Ultimate Launch', '699 €', '+ boutique ou Shopify · 629 € en une fois', true], ['Premium', '999 €', '+ compta 1re année · 899 € en une fois', false]];
  for (let i = 0; i < 3; i++) { const y = 1.25 + i * 0.98, hi = of[i][3];
    box(s, X, y, W, 0.86, hi ? GOLD : '17284A');
    txt(s, of[i][0] + (hi ? '  · RECOMMANDÉE' : ''), { x: X + 0.18, y: y + 0.08, w: 3, h: 0.3, fontSize: 13, bold: true, color: hi ? NAVY : GOLD });
    txt(s, of[i][2], { x: X + 0.18, y: y + 0.42, w: 3.0, h: 0.38, fontSize: 10.5, color: hi ? NAVY : 'D7DCE6' });
    txt(s, of[i][1], { x: X + 3.1, y, w: 1.2, h: 0.86, fontSize: 24, bold: true, color: hi ? NAVY : 'FFFFFF', align: 'right', valign: 'middle' }); }
  txt(s, 'Paiement en 2 fois possible pour Launch et Premium. Et jusqu’au 31 décembre : l’offre Nouveau-Mexique →', { x: X, y: 4.2, w: W, h: 0.6, fontSize: 11, bold: true, color: 'FFFFFF' });
  s.addNotes("Nos trois formules au Wyoming : Ultimate à 499 euros, Ultimate Launch à 699 euros avec la boutique ou Shopify, c'est celle qu'on recommande, et Premium à 999 euros avec la comptabilité de la première année. Payées en une fois, Launch passe à 629 et Premium à 899. Et la bonne nouvelle, c'est l'offre spéciale de fin d'année, slide suivante.");

  // 15. NOUVEAU-MEXIQUE
  s = P('retraites', 'Offre spéciale fin d’année : Nouveau-Mexique');
  pill(s, X, 1.25, W, 0.4, 'Jusqu’au 31 décembre 2026 seulement', GOLD, NAVY, 13);
  const nm = [['Ultimate', '399 €', '499 €', 'Économisez 100 €', false], ['Ultimate Launch', '549 €', '699 €', 'Économisez 150 € · boutique ou Shopify', true], ['Premium', '799 €', '999 €', '719 € en une fois, ou 400 € + 399 €', false]];
  for (let i = 0; i < 3; i++) { const y = 1.82 + i * 0.85, hi = nm[i][4];
    box(s, X, y, W, 0.75, hi ? 'FFFFFF' : '17284A');
    txt(s, nm[i][0] + ' NM', { x: X + 0.18, y: y + 0.06, w: 2.6, h: 0.3, fontSize: 13, bold: true, color: hi ? DGOLD : GOLD });
    txt(s, nm[i][3], { x: X + 0.18, y: y + 0.38, w: 2.75, h: 0.32, fontSize: 10, color: hi ? MUTED : 'D7DCE6' });
    txt(s, [{ text: nm[i][1], options: { fontSize: 22, bold: true, color: hi ? NAVY : 'FFFFFF', breakLine: true } }, { text: nm[i][2], options: { fontSize: 11, strike: 'sngStrike', color: hi ? MUTED : 'A9B2C3' } }],
      { x: X + 3.0, y, w: 1.3, h: 0.75, align: 'right', valign: 'middle' }); }
  txt(s, 'Même contenu qu’au Wyoming + pas de rapport annuel + Ma compta offerte 12 mois.', { x: X, y: 4.4, w: W, h: 0.5, fontSize: 11, bold: true, color: 'FFFFFF' });
  s.addNotes("Et l'offre spéciale de fin d'année, valable uniquement jusqu'au 31 décembre : les mêmes formules, créées au Nouveau-Mexique, à prix réduit. Ultimate à 399 euros au lieu de 499, Ultimate Launch avec la boutique ou Shopify à 549 euros au lieu de 699, et Premium à 799 euros au lieu de 999, ou même 719 euros si vous payez en une fois. Au Nouveau-Mexique, en plus, il n'y a pas de rapport annuel à déposer. Ne laissez pas passer la date !");

  // 16. COMMANDER
  s = P('voyage', 'Commander avec le lien de Katia');
  box(s, X, 1.25, 1.75, 1.75, 'FFFFFF');
  s.addImage({ path: IMG + 'qr.png', x: X + 0.1, y: 1.35, w: 1.55, h: 1.55, objectName: 'QR code' });
  txt(s, [{ text: 'Scannez ou ouvrez :', options: { color: 'FFFFFF', breakLine: true } }, { text: 'llcfacile.com/commander', options: { bold: true, color: GOLD, breakLine: true } }, { text: '?code=KATIA-JWJY', options: { bold: true, color: GOLD } }],
    { x: X + 1.95, y: 1.3, w: 2.5, h: 1.2, fontSize: 12 });
  const cmd = ['Choisissez votre formule', 'Pièce d’identité + paiement en ligne sécurisé', 'On s’occupe de tout, suivi 6 mois'];
  for (let i = 0; i < 3; i++) { const y = 3.2 + i * 0.45;
    s.addShape(pres.shapes.OVAL, { x: X, y, w: 0.34, h: 0.34, fill: { color: GOLD }, line: { color: GOLD } });
    txt(s, String(i + 1), { x: X, y, w: 0.34, h: 0.34, fontSize: 12, bold: true, color: NAVY, align: 'center', valign: 'middle' });
    txt(s, cmd[i], { x: X + 0.48, y, w: W - 0.48, h: 0.34, fontSize: 12, bold: true, color: 'FFFFFF', valign: 'middle' }); }
  txt(s, 'WhatsApp : France +33 7 80 80 31 30 · Maroc +212 6 63 28 51 19', { x: X, y: 4.6, w: W, h: 0.3, fontSize: 10, color: 'D7DCE6' });
  s.addNotes("Pour commander, passez par le lien de Katia ou scannez ce code : llcfacile.com/commander, code KATIA-JWJY. Vous choisissez votre formule, vous envoyez votre pièce d'identité, vous payez en ligne de façon sécurisée, et on s'occupe de tout. Une question ? WhatsApp, on répond en français.");

  // 18. CONTACT
  s = pres.addSlide({ masterName: 'COVER', sectionTitle: 'Offres et commande' });
  s.addImage({ path: IMG + PR.img, x: 0.85, y: 0.35, w: 3.1, h: 3.1, objectName: PR.nom });
  txt(s, PR.nom + ', votre interlocuteur', { x: 0.45, y: 3.55, w: 3.9, h: 0.38, fontSize: 17, bold: true, color: 'FFFFFF', align: 'center' });
  txt(s, PR.tels.map((t, i) => ({ text: t, options: i < PR.tels.length - 1 ? { breakLine: true } : {} })),
    { x: 0.45, y: 3.95, w: 3.9, h: 0.6, fontSize: 12, bold: true, color: GOLD, align: 'center' });
  txt(s, 'Plus d’informations ? Contactez-nous', { x: 4.75, y: 0.4, w: 4.9, h: 0.6, fontSize: 22, bold: true, color: 'FFFFFF', valign: 'middle' });
  const ct = [['FaWhatsapp', 'Maroc (WhatsApp)', '+212 6 63 28 51 19'], ['FaWhatsapp', 'France (WhatsApp)', '+33 7 80 80 31 30'],
    ['FaEnvelope', 'E-mail', 'contact@llcfacile.com']];
  for (let i = 0; i < ct.length; i++) { const y = 1.12 + i * 0.6;
    await circIcon(s, 4.75, y, 0.46, ct[i][0], ct[i][0] === 'FaWhatsapp' ? '25D366' : GOLD, ct[i][0] === 'FaWhatsapp' ? 'FFFFFF' : NAVY);
    txt(s, ct[i][1], { x: 5.35, y: y - 0.04, w: 4.2, h: 0.22, fontSize: 10, color: 'C9CFDA' });
    txt(s, ct[i][2], { x: 5.35, y: y + 0.17, w: 4.2, h: 0.32, fontSize: 16, bold: true, color: 'FFFFFF' }); }
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 4.75, y: 3.0, w: 1.85, h: 1.85, fill: { color: 'FFFFFF' }, line: { color: GOLD, width: 1.5 }, rectRadius: 0.1 });
  s.addImage({ path: IMG + 'qr.png', x: 4.85, y: 3.1, w: 1.65, h: 1.65, objectName: 'QR code commande' });
  txt(s, [{ text: 'Scannez pour commander votre LLC', options: { bold: true, color: 'FFFFFF', fontSize: 14, breakLine: true } },
    { text: 'llcfacile.com/commander?code=KATIA-JWJY', options: { color: 'D7DCE6', fontSize: 10 } }], { x: 6.8, y: 3.0, w: 2.85, h: 0.8, valign: 'top' });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 6.8, y: 3.95, w: 2.85, h: 0.9, fill: { color: GOLD }, line: { color: GOLD }, rectRadius: 0.12 });
  txt(s, [{ text: 'Donnez le code :', options: { color: NAVY, breakLine: true } }, { text: 'KATIA-JWJY', options: { color: NAVY, bold: true, fontSize: 20 } }],
    { x: 6.95, y: 3.95, w: 2.6, h: 0.9, fontSize: 13, bold: true, valign: 'middle' });
  txt(s, 'Nous répondons à toutes vos questions, en français.', { x: 0.45, y: 4.75, w: 3.9, h: 0.35, fontSize: 12, color: GOLD, align: 'center' });
  s.addNotes("Merci à tous pour ce moment ! Vous pouvez m'écrire directement, " + PR.nom + ", sur WhatsApp " + PR.telsDit + ". Vous pouvez aussi écrire à l'équipe sur WhatsApp : au Maroc au +212 6 63 28 51 19, en France au +33 7 80 80 31 30, ou par e-mail à contact@llcfacile.com. Pour commander, scannez simplement ce QR code avec votre téléphone : il ouvre la commande avec le code de Katia. Et quand vous nous contactez, donnez le code KATIA-JWJY, c'est comme ça qu'on sait que vous venez du live. Nous répondrons à toutes vos questions.");

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log('ok', OUT);
})().catch(e => { console.error(e); process.exit(1); });
