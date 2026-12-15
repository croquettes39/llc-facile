const pptxgen = require('pptxgenjs');
const React = require('react'); const RDS = require('react-dom/server');
const sharp = require('sharp');
const fa = require('react-icons/fa');
const { applyTheme } = require('/mnt/skills/public/pptx/scripts/apply_theme.js');
const IMG = '/home/claude/live/img/';
const OUT = process.argv[2] || 'deck.pptx';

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
  s.addShape(pres.shapes.OVAL, { x: 5.9, y: 0.45, w: 4.6, h: 4.6, fill: { color: '17284A' }, line: { color: GOLD, width: 2 } });
  s.addImage({ path: IMG + 'sarah-pied.png', x: 6.95, y: 0.3, w: 1.78, h: 5.28, objectName: 'Sarah' });
  txt(s, 'EN DIRECT · KATIA MÉDIUM × LLC FACILE', { x: 0.6, y: 0.75, w: 5.4, h: 0.3, fontSize: 12, bold: true, color: GOLD, charSpacing: 2 });
  txt(s, 'Votre société à l’international, simplement', { x: 0.6, y: 1.1, w: 5.1, h: 1.65, fontSize: 34, bold: true, color: 'FFFFFF', fontFace: 'Calibri', valign: 'top' });
  txt(s, 'LLC américaine · Société au Royaume-Uni · Boutique en ligne visible par l’IA', { x: 0.6, y: 2.9, w: 5.2, h: 0.7, fontSize: 16, color: 'D7DCE6' });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y: 3.9, w: 3.3, h: 0.55, fill: { color: GOLD }, line: { color: GOLD }, rectRadius: 0.27 });
  txt(s, 'Code partenaire : KATIA-JWJY', { x: 0.6, y: 3.9, w: 3.3, h: 0.55, fontSize: 15, bold: true, color: NAVY, align: 'center', valign: 'middle' });
  txt(s, 'llcfacile.com', { x: 0.6, y: 4.75, w: 3, h: 0.3, fontSize: 12, color: 'C9CFDA' });
  s.addNotes("Bienvenue à tous ! Ce soir avec Katia, on vous explique pas à pas comment créer votre société à l'international : la LLC américaine, la société au Royaume-Uni, et comment vendre en ligne sans stock. Gardez bien le code KATIA-JWJY : c'est lui qui vous donne accès aux offres ce soir.");

  // ---------- 2. QUI SOMMES-NOUS
  s = pres.addSlide({ masterName: 'LIGHT', sectionTitle: 'Présentation' });
  T(s, 'LLC Facile, qui sommes-nous ?');
  card(s, 0.5, 1.25, 2.9, 3.75, 'FFFFFF', 'Carte Sarah');
  s.addImage({ path: IMG + 'sarah-buste.png', x: 1.0, y: 1.32, w: 1.9, h: 3.03, objectName: 'Sarah' });
  txt(s, 'Sarah, LLC Facile', { x: 0.5, y: 4.42, w: 2.9, h: 0.3, fontSize: 14, bold: true, align: 'center' });
  txt(s, 'Votre interlocutrice ce soir', { x: 0.5, y: 4.68, w: 2.9, h: 0.25, fontSize: 11, color: MUTED, align: 'center' });
  const who = [
    ['FaUsers', 'Fondée et dirigée par des entrepreneurs suisses', 'L’expérience, la qualité de travail et la droiture suisses.'],
    ['FaBalanceScale', 'Une équipe complète', 'Direction, juriste, comptable et conseillers.'],
    ['FaLaptop', '100 % à distance, en français', 'Et en darija pour nos clients au Maroc.'],
    ['FaHandsHelping', '6 mois d’accompagnement', 'On reste à vos côtés après la création.'],
  ];
  for (let i = 0; i < who.length; i++) {
    const y = 1.3 + i * 0.93;
    await circIcon(s, 3.8, y, 0.62, who[i][0], NAVY, GOLD);
    txt(s, who[i][1], { x: 4.6, y: y - 0.02, w: 4.9, h: 0.34, fontSize: 16, bold: true });
    txt(s, who[i][2], { x: 4.6, y: y + 0.32, w: 4.9, h: 0.3, fontSize: 13, color: MUTED });
  }
  s.addNotes("LLC Facile, c'est une équipe fondée et dirigée par des entrepreneurs suisses. On a un juriste et un comptable dans l'équipe, des conseillers sur WhatsApp, et on vous accompagne 6 mois après la création. Tout se fait à distance, en français.");

  // ---------- 3. LLC C'EST QUOI
  pres.addSection({ title: 'La LLC' });
  s = pres.addSlide({ masterName: 'LIGHT', sectionTitle: 'La LLC' });
  T(s, 'Une LLC, c’est quoi ?');
  card(s, 0.5, 1.25, 9.0, 1.15, NAVY, 'Définition');
  txt(s, [{ text: 'Une LLC, c’est comme une SARL : ', options: { color: 'FFFFFF' } }, { text: 'ça s’appelle juste LLC aux États-Unis.', options: { color: GOLD } }],
    { x: 0.8, y: 1.25, w: 8.4, h: 1.15, fontSize: 22, bold: true, valign: 'middle' });
  const llc = [
    ['FaFlagUsa', 'Wyoming ou Nouveau-Mexique', 'Deux États simples et peu coûteux. Au Nouveau-Mexique, pas de rapport annuel à déposer.'],
    ['FaUserShield', 'Anonyme vis-à-vis du public', 'Votre nom n’apparaît pas sur le registre public. L’IRS, la banque et Stripe connaissent votre identité.'],
    ['FaPassport', 'Créée à distance', 'Pas de visa, pas de voyage : une pièce d’identité suffit. Tout se fait en ligne.'],
  ];
  for (let i = 0; i < 3; i++) {
    const x = 0.5 + i * 3.07;
    card(s, x, 2.65, 2.86, 2.35, 'FFFFFF', 'Carte ' + (i+1));
    await circIcon(s, x + 0.25, 2.85, 0.6, llc[i][0], SAND, DGOLD);
    txt(s, llc[i][1], { x: x + 0.25, y: 3.52, w: 2.45, h: 0.55, fontSize: 15, bold: true });
    txt(s, llc[i][2], { x: x + 0.25, y: 4.1, w: 2.42, h: 0.85, fontSize: 12, color: MUTED });
  }
  s.addNotes("Une LLC, c'est tout simplement l'équivalent d'une SARL, mais aux États-Unis. On la crée au Wyoming ou au Nouveau-Mexique. Elle est anonyme vis-à-vis du public : votre nom n'est pas sur le registre. Et vous n'avez pas besoin de vous déplacer.");

  // ---------- 4. INCLUS
  s = pres.addSlide({ masterName: 'DARK', sectionTitle: 'La LLC' });
  T(s, 'Tout ce qui est inclus');
  const inc = [
    ['FaPhone', 'Numéro de téléphone américain'], ['FaMapMarkerAlt', 'Domiciliation au Wyoming pendant 12 mois'],
    ['FaIdCard', 'EIN : votre numéro fiscal américain'], ['FaUniversity', '2 ou 3 comptes bancaires pro US, au choix (Mercury, Wise, Airwallex)'],
    ['FaCreditCard', 'Stripe, PayPal et Payoneer pour encaisser'], ['FaHandsHelping', '6 mois d’accompagnement sur WhatsApp'],
  ];
  for (let i = 0; i < 6; i++) {
    const col = i % 3, row = Math.floor(i / 3), x = 0.5 + col * 3.07, y = 1.3 + row * 1.75;
    card(s, x, y, 2.86, 1.55, '17284A', 'Inclus ' + (i+1));
    await circIcon(s, x + 0.22, y + 0.22, 0.55, inc[i][0], GOLD, NAVY);
    txt(s, inc[i][1], { x: x + 0.22, y: y + 0.85, w: 2.45, h: 0.62, fontSize: 13, bold: true, color: 'FFFFFF' });
  }
  txt(s, 'Ouverture des comptes soumise à l’acceptation de chaque banque.', { x: 0.5, y: 4.85, w: 6, h: 0.25, fontSize: 10, color: 'A9B2C3', italic: true });
  s.addNotes("Dans toutes nos formules : un numéro américain, la domiciliation 12 mois, l'EIN, l'ouverture de 2 ou 3 comptes bancaires pro américains, Stripe, PayPal et Payoneer, et 6 mois d'accompagnement. Au Maroc par exemple, la domiciliation se paie à part : chez nous elle est incluse.");

  // ---------- 5. PAYS
  s = pres.addSlide({ masterName: 'LIGHT', sectionTitle: 'La LLC' });
  T(s, 'Les avantages selon votre pays');
  const pays = [
    ['France', 'Vendez aux États-Unis et à l’international : numéro US, comptes en dollars, Stripe, Amazon US. Gardez votre activité en France, la LLC sert à l’international.'],
    ['Belgique', 'Encaissez en dollars ou en euros avec Stripe, PayPal et Payoneer. Tout à distance : une pièce d’identité suffit.'],
    ['Suisse', 'Fondée par des entrepreneurs suisses comme vous. Prix indiqués en francs : à partir de 479 CHF.'],
    ['Maroc', 'Stripe et PayPal enfin accessibles, prix en dirhams, un conseiller qui parle darija, et des fournisseurs marocains pour votre boutique.'],
  ];
  for (let i = 0; i < 4; i++) {
    const col = i % 2, row = Math.floor(i / 2), x = 0.5 + col * 4.6, y = 1.25 + row * 1.9;
    card(s, x, y, 4.4, 1.72, 'FFFFFF', 'Pays ' + pays[i][0]);
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + 0.25, y: y + 0.22, w: 1.3, h: 0.36, fill: { color: NAVY }, line: { color: NAVY }, rectRadius: 0.18 });
    txt(s, pays[i][0], { x: x + 0.25, y: y + 0.22, w: 1.3, h: 0.36, fontSize: 13, bold: true, color: GOLD, align: 'center', valign: 'middle' });
    txt(s, pays[i][1], { x: x + 0.25, y: y + 0.7, w: 3.9, h: 0.95, fontSize: 13, color: NAVY });
  }
  s.addNotes("Selon où vous vivez, la LLC vous ouvre des portes différentes. France et Belgique : vendre à l'international, encaisser en dollars. Suisse : on est des entrepreneurs suisses, les prix sont aussi en francs. Maroc : c'est souvent la seule façon d'avoir Stripe et PayPal, et on a des fournisseurs marocains.");

  // ---------- 6. IMPOTS
  s = pres.addSlide({ masterName: 'LIGHT', sectionTitle: 'La LLC' });
  T(s, 'Et les impôts, concrètement ?');
  const tax = [
    ['LLC au Wyoming ou au Nouveau-Mexique', ['0 % d’impôt d’État sur les bénéfices', 'Aucun salarié à embaucher, aucun bureau sur place', 'Vos impôts se déclarent dans votre pays de résidence']],
    ['Société au Royaume-Uni (Ltd)', ['Impôt britannique : 19 % jusqu’à 50 000 £ de bénéfice', 'Aucun salarié à embaucher, aucun bureau sur place', 'Le nom du dirigeant est public sur le registre']],
  ];
  for (let i = 0; i < 2; i++) {
    const x = 0.5 + i * 4.6;
    card(s, x, 1.25, 4.4, 2.75, 'FFFFFF', 'Impôts ' + (i+1));
    txt(s, tax[i][0], { x: x + 0.3, y: 1.42, w: 3.9, h: 0.4, fontSize: 16, bold: true, color: DGOLD });
    for (let j = 0; j < 3; j++) {
      await circIcon(s, x + 0.3, 2.0 + j * 0.62, 0.36, 'FaCheck', NAVY, GOLD);
      txt(s, tax[i][1][j], { x: x + 0.8, y: 1.98 + j * 0.62, w: 3.45, h: 0.5, fontSize: 13, valign: 'middle' });
    }
  }
  card(s, 0.5, 4.2, 9.0, 0.8, NAVY, 'À retenir');
  txt(s, 'À retenir : les impôts se paient là où vous vivez. Notre comptable vous oriente selon votre situation.',
    { x: 0.8, y: 4.2, w: 8.4, h: 0.8, fontSize: 14, bold: true, color: 'FFFFFF', valign: 'middle' });
  s.addNotes("Question qu'on nous pose tout le temps. Au Wyoming et au Nouveau-Mexique, il n'y a pas d'impôt d'État sur les bénéfices, et vous n'avez besoin d'aucun salarié ni bureau sur place. Mais attention, on reste honnêtes : vous déclarez vos revenus dans votre pays de résidence. La Ltd britannique, elle, paie 19 % d'impôt au Royaume-Uni. Notre comptable vous oriente pour votre cas.");

  // ---------- 7. UK
  s = pres.addSlide({ masterName: 'LIGHT', sectionTitle: 'La LLC' });
  T(s, 'Aussi : votre société au Royaume-Uni');
  card(s, 0.5, 1.25, 3.4, 3.75, NAVY, 'Prix Ltd');
  txt(s, 'Ltd britannique', { x: 0.8, y: 1.5, w: 2.8, h: 0.35, fontSize: 15, bold: true, color: GOLD });
  txt(s, '349 €', { x: 0.8, y: 1.95, w: 2.8, h: 1.0, fontSize: 60, bold: true, color: 'FFFFFF' });
  txt(s, 'tout compris, frais officiels de Companies House inclus', { x: 0.8, y: 3.05, w: 2.8, h: 0.6, fontSize: 13, color: 'D7DCE6' });
  txt(s, 'Commande sur WhatsApp', { x: 0.8, y: 4.3, w: 2.8, h: 0.35, fontSize: 13, bold: true, color: GOLD });
  const uk = [['FaLandmark', 'Créée à distance avec un prestataire agréé au Royaume-Uni'], ['FaMapMarkerAlt', 'Une adresse officielle à Londres'],
    ['FaHandsHelping', '6 mois d’accompagnement inclus'], ['FaGift', 'Ma compta offerte 12 mois (voir slide suivante)']];
  for (let i = 0; i < 4; i++) {
    const y = 1.35 + i * 0.9;
    await circIcon(s, 4.3, y, 0.58, uk[i][0], SAND, DGOLD);
    txt(s, uk[i][1], { x: 5.1, y: y, w: 4.4, h: 0.58, fontSize: 15, bold: true, valign: 'middle' });
  }
  s.addNotes("On propose aussi la société au Royaume-Uni, une Ltd, à 349 euros tout compris, avec les frais officiels. Création à distance, adresse à Londres, 6 mois d'accompagnement. Pour celle-ci, la commande se fait sur WhatsApp.");

  // ---------- 8. MA COMPTA
  s = pres.addSlide({ masterName: 'DARK', sectionTitle: 'La LLC' });
  T(s, 'Offert : l’application comptable, 12 mois');
  s.addImage({ path: IMG + 'macompta.png', x: 0.5, y: 1.35, w: 4.8, h: 2.82, objectName: 'Aperçu Ma compta' });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.5, y: 4.35, w: 4.8, h: 0.6, fill: { color: GOLD }, line: { color: GOLD }, rectRadius: 0.3 });
  txt(s, 'Gratuite 12 mois · commandes jusqu’au 9 mars 2027', { x: 0.6, y: 4.35, w: 4.6, h: 0.6, fontSize: 12, bold: true, color: NAVY, align: 'center', valign: 'middle' });
  const mc = [['FaCamera', 'Recettes, dépenses et factures en photo'], ['FaLink', 'Stripe, PayPal, Wise et Mercury connectés'],
    ['FaFileExport', 'Export pour le comptable en un clic'], ['FaMobileAlt', 'Sur téléphone et ordinateur']];
  for (let i = 0; i < 4; i++) {
    const y = 1.4 + i * 0.9;
    await circIcon(s, 5.7, y, 0.55, mc[i][0], GOLD, NAVY);
    txt(s, mc[i][1], { x: 6.45, y: y, w: 3.1, h: 0.55, fontSize: 14, bold: true, color: 'FFFFFF', valign: 'middle' });
  }
  s.addNotes("Gros cadeau : notre application de comptabilité Ma compta est 100 % gratuite pendant 12 mois pour toute société commandée jusqu'au 9 mars 2027. Vous prenez vos factures en photo, vos comptes Stripe, PayPal, Wise ou Mercury se connectent, et vous envoyez tout à votre comptable en un clic.");

  // ---------- 9. DIVIDER VENDRE
  pres.addSection({ title: 'Vendre en ligne' });
  s = pres.addSlide({ masterName: 'DARK', sectionTitle: 'Vendre en ligne' });
  T(s, 'Faire du business partout dans le monde');
  const biz = [['FaGlobeAmericas', 'Clients du monde entier', 'Amazon US, marketplaces, clients américains et européens.'],
    ['FaDollarSign', 'Encaissez en dollars et en euros', 'Cartes du monde entier avec Stripe et PayPal, au nom de votre LLC.'],
    ['FaStore', 'Une boutique ouverte jour et nuit', 'Vous vendez même quand vous dormez.']];
  for (let i = 0; i < 3; i++) {
    const x = 0.5 + i * 3.07;
    await circIcon(s, x + 0.95, 1.45, 0.95, biz[i][0], GOLD, NAVY);
    txt(s, biz[i][1], { x, y: 2.6, w: 2.86, h: 0.65, fontSize: 17, bold: true, color: 'FFFFFF', align: 'center' });
    txt(s, biz[i][2], { x: x + 0.1, y: 3.3, w: 2.66, h: 0.9, fontSize: 13, color: 'D7DCE6', align: 'center' });
  }
  s.addNotes("Deuxième partie : avec votre société, vous pouvez vendre partout. Clients américains, européens, Amazon US. Vous encaissez en dollars et en euros. Et avec une boutique en ligne, vous vendez 24 heures sur 24.");

  // ---------- 10. IA
  s = pres.addSlide({ masterName: 'LIGHT', sectionTitle: 'Vendre en ligne' });
  T(s, 'Demain, c’est l’IA qui recommande les sites');
  card(s, 0.5, 1.25, 4.2, 3.75, NAVY, 'Exemple conversation IA');
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 1.6, y: 1.5, w: 2.85, h: 0.75, fill: { color: '2A3B5E' }, line: { color: '2A3B5E' }, rectRadius: 0.12 });
  txt(s, '« Où acheter un réveil lumineux livré en France ? »', { x: 1.75, y: 1.5, w: 2.6, h: 0.75, fontSize: 12, color: 'FFFFFF', valign: 'middle', italic: true });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.75, y: 2.45, w: 3.4, h: 1.6, fill: { color: 'FFFFFF' }, line: { color: 'FFFFFF' }, rectRadius: 0.12 });
  await circIcon(s, 0.9, 2.6, 0.42, 'FaRobot', GOLD, NAVY);
  txt(s, [{ text: 'Voici des boutiques à découvrir :', options: { breakLine: true } }, { text: '★ Votre boutique', options: { bold: true, color: DGOLD, breakLine: true } }, { text: 'Livraison en France, paiement sécurisé…' }],
    { x: 1.45, y: 2.6, w: 2.6, h: 1.35, fontSize: 12, color: NAVY });
  txt(s, 'Exemple illustratif', { x: 0.75, y: 4.25, w: 3.4, h: 0.3, fontSize: 10, color: 'A9B2C3', italic: true });
  const ia = [['FaSearch', 'Les gens cherchent de plus en plus avec ChatGPT, Gemini, Claude ou Perplexity'],
    ['FaCode', 'Nos sites sont construits pour être lus et compris par l’IA'],
    ['FaSitemap', 'Contenu clair, données structurées, fichier spécial pour les IA'],
    ['FaRocket', 'Une longueur d’avance : plus de chances d’être proposé']];
  for (let i = 0; i < 4; i++) {
    const y = 1.3 + i * 0.92;
    await circIcon(s, 5.0, y, 0.55, ia[i][0], SAND, DGOLD);
    txt(s, ia[i][1], { x: 5.75, y: y - 0.05, w: 3.75, h: 0.68, fontSize: 13, bold: true, valign: 'middle' });
  }
  s.addNotes("Le monde change : de plus en plus de gens ne cherchent plus sur Google, ils demandent à une IA comme ChatGPT. Nous avons pris de l'avance : nos sites sont construits pour que l'IA les comprenne et puisse les proposer. Données structurées, contenu clair, fichier dédié aux IA. Vous avez plus de chances d'être proposé.");

  // ---------- 11. SHOPIFY
  s = pres.addSlide({ masterName: 'LIGHT', sectionTitle: 'Vendre en ligne' });
  T(s, 'Shopify, c’est quoi ?');
  txt(s, 'Shopify est l’une des plateformes de boutique en ligne les plus utilisées au monde : votre magasin sur internet, sans coder.', { x: 0.5, y: 1.25, w: 4.3, h: 0.95, fontSize: 15 });
  const sh = [['FaShoppingCart', 'Boutique clé en main, sur ordinateur et téléphone'], ['FaCreditCard', 'Paiements, commandes et suivi au même endroit'],
    ['FaTools', 'Nous la créons, la configurons et la relions aux fournisseurs']];
  for (let i = 0; i < 3; i++) {
    const y = 2.35 + i * 0.85;
    await circIcon(s, 0.5, y, 0.55, sh[i][0], NAVY, GOLD);
    txt(s, sh[i][1], { x: 1.25, y: y - 0.02, w: 3.6, h: 0.6, fontSize: 14, bold: true, valign: 'middle' });
  }
  s.addImage({ path: IMG + 'boutique.png', x: 5.0, y: 1.45, w: 4.6, h: 2.85, objectName: 'Aperçu boutique' });
  txt(s, 'Aperçu d’exemple (boutique fictive). Inclus dans Ultimate Launch et Premium.', { x: 5.0, y: 4.45, w: 4.5, h: 0.4, fontSize: 10, color: MUTED, italic: true });
  s.addNotes("Shopify, c'est une plateforme qui vous permet d'avoir votre magasin sur internet sans savoir coder. Vos paiements, vos commandes, tout est au même endroit. Nous, on vous la crée, on la configure et on la branche directement sur les fournisseurs.");

  // ---------- 12. DROPSHIPPING
  s = pres.addSlide({ masterName: 'LIGHT', sectionTitle: 'Vendre en ligne' });
  T(s, 'Vendre sans stock : comment ça marche');
  const st = [['FaShoppingBag', '1. Le client commande', 'sur votre boutique et paie en ligne'],
    ['FaTruck', '2. Le fournisseur reçoit', 'sa part : le produit et l’envoi'],
    ['FaWallet', '3. Il livre votre client', 'et tout ce qui reste est pour vous']];
  for (let i = 0; i < 3; i++) {
    const x = 0.5 + i * 3.07;
    card(s, x, 1.25, 2.6, 2.0, 'FFFFFF', 'Étape ' + (i+1));
    await circIcon(s, x + 0.95, 1.4, 0.7, st[i][0], NAVY, GOLD);
    txt(s, st[i][1], { x: x + 0.1, y: 2.2, w: 2.4, h: 0.35, fontSize: 15, bold: true, align: 'center' });
    txt(s, st[i][2], { x: x + 0.15, y: 2.57, w: 2.3, h: 0.6, fontSize: 12, color: MUTED, align: 'center' });
    if (i < 2) s.addImage({ data: await icon('FaArrowRight', GOLD), x: x + 2.7, y: 2.1, w: 0.3, h: 0.3 });
  }
  card(s, 0.5, 3.5, 5.3, 1.5, NAVY, 'Exemple');
  txt(s, [{ text: 'Exemple : ', options: { bold: true, color: GOLD } }, { text: 'un produit vendu 49 €, produit + envoi au fournisseur 20 €, il vous reste 29 €.', options: { color: 'FFFFFF' } }],
    { x: 0.75, y: 3.62, w: 4.85, h: 0.85, fontSize: 14 });
  txt(s, 'Exemple indicatif, avant publicité et frais. Les ventes dépendent des produits et de votre publicité.', { x: 0.75, y: 4.45, w: 4.85, h: 0.45, fontSize: 10, color: 'A9B2C3', italic: true });
  const zero = ['Pas de stock', 'Pas de colis à envoyer', 'Pas d’entrepôt'];
  for (let i = 0; i < 3; i++) {
    const y = 3.5 + i * 0.52;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 6.1, y, w: 3.4, h: 0.42, fill: { color: SAND }, line: { color: SAND }, rectRadius: 0.21 });
    txt(s, '✓  ' + zero[i], { x: 6.3, y, w: 3.1, h: 0.42, fontSize: 14, bold: true, color: DGOLD, valign: 'middle' });
  }
  s.addNotes("Le principe est simple. Votre client commande et paie sur votre boutique. Une partie de l'argent part automatiquement chez le fournisseur pour le produit et l'envoi. Le fournisseur livre votre client. Et tout ce qui reste, c'est pour vous. Pas de stock, pas de colis, rien à gérer.");

  // ---------- 13. PRODUITS & FOURNISSEURS
  s = pres.addSlide({ masterName: 'LIGHT', sectionTitle: 'Vendre en ligne' });
  T(s, 'Produits gagnants, fournisseurs sérieux');
  const prods = [['p01', 'Bague connectée'], ['p02', 'Masque LED'], ['p04', 'Pistolet de massage'], ['p08', 'Mini projecteur'], ['p09', 'Blender portable'], ['p12', 'Diffuseur flamme']];
  for (let i = 0; i < 6; i++) {
    const col = i % 3, row = Math.floor(i / 3), x = 0.5 + col * 1.6, y = 1.25 + row * 1.9;
    card(s, x, y, 1.45, 1.75, 'FFFFFF', 'Produit ' + (i+1));
    s.addImage({ path: IMG + prods[i][0] + '.jpg', x: x + 0.1, y: y + 0.1, w: 1.25, h: 1.25, rounding: false });
    txt(s, prods[i][1], { x: x + 0.05, y: y + 1.38, w: 1.35, h: 0.3, fontSize: 10, bold: true, align: 'center' });
  }
  const fo = [['FaFire', '30 produits tendance, prêts à installer', 'Photos, prix conseillés et fournisseurs.'],
    ['FaHandshake', 'Un réseau de fournisseurs qui ont pignon sur rue', 'Nous faisons le lien entre vous et eux.'],
    ['FaMapMarkedAlt', 'France, Belgique, Suisse… et le Maroc', 'Des fournisseurs marocains pour vendre au Maroc.']];
  for (let i = 0; i < 3; i++) {
    const y = 1.3 + i * 1.25;
    await circIcon(s, 5.5, y, 0.55, fo[i][0], NAVY, GOLD);
    txt(s, fo[i][1], { x: 6.2, y: y - 0.05, w: 3.35, h: 0.55, fontSize: 14, bold: true });
    txt(s, fo[i][2], { x: 6.2, y: y + 0.5, w: 3.35, h: 0.45, fontSize: 12, color: MUTED });
  }
  s.addNotes("On ne vous laisse pas chercher seuls. On a déjà sélectionné des produits qui fonctionnent très bien dans toutes sortes de rubriques, et on a le réseau de fournisseurs qui ont pignon sur rue : pour la France, la Belgique, la Suisse, et des fournisseurs marocains pour ceux qui veulent vendre au Maroc. Vous, vous vendez.");

  // ---------- 14. OFFRES
  pres.addSection({ title: 'Offres et commande' });
  s = pres.addSlide({ masterName: 'LIGHT', sectionTitle: 'Offres et commande' });
  T(s, 'Nos offres');
  const of = [
    ['Ultimate', '499 €', 'La société + tout ce qui est inclus', null, false],
    ['Ultimate Launch', '699 €', 'Tout Ultimate + votre boutique en ligne ou Shopify', '629 € si payée en une fois', true],
    ['Premium', '999 €', 'Tout Launch + la comptabilité de la 1re année', '899 € si payée en une fois', false],
  ];
  for (let i = 0; i < 3; i++) {
    const x = 0.5 + i * 3.07, hi = of[i][4];
    card(s, x, 1.25, 2.86, 2.55, hi ? NAVY : 'FFFFFF', 'Offre ' + of[i][0]);
    if (hi) { s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + 0.7, y: 1.1, w: 1.46, h: 0.3, fill: { color: GOLD }, line: { color: GOLD }, rectRadius: 0.15 });
      txt(s, 'RECOMMANDÉE', { x: x + 0.7, y: 1.1, w: 1.46, h: 0.3, fontSize: 10, bold: true, color: NAVY, align: 'center', valign: 'middle' }); }
    txt(s, of[i][0], { x: x + 0.25, y: 1.5, w: 2.4, h: 0.35, fontSize: 16, bold: true, color: hi ? GOLD : DGOLD });
    txt(s, of[i][1], { x: x + 0.25, y: 1.88, w: 2.4, h: 0.7, fontSize: 38, bold: true, color: hi ? 'FFFFFF' : NAVY });
    txt(s, of[i][2], { x: x + 0.25, y: 2.62, w: 2.4, h: 0.6, fontSize: 12, color: hi ? 'D7DCE6' : MUTED });
    if (of[i][3]) txt(s, of[i][3], { x: x + 0.25, y: 3.3, w: 2.4, h: 0.3, fontSize: 12, bold: true, color: hi ? GOLD : DGOLD });
  }
  card(s, 0.5, 4.0, 9.0, 1.0, SAND, 'Paiement');
  txt(s, [{ text: 'Paiement en 2 fois possible ', options: { bold: true, color: DGOLD } },
          { text: 'pour Ultimate Launch et Premium · Ltd britannique : 349 € tout compris', options: { color: NAVY, breakLine: true } },
          { text: 'Et jusqu’au 31 décembre : l’offre spéciale Nouveau-Mexique →', options: { bold: true, color: NAVY } }],
    { x: 0.75, y: 4.05, w: 8.5, h: 0.9, fontSize: 14, valign: 'middle' });
  s.addNotes("Nos trois formules au Wyoming : Ultimate à 499 euros, Ultimate Launch à 699 euros avec la boutique ou Shopify, c'est celle qu'on recommande, et Premium à 999 euros avec la comptabilité de la première année. Payées en une fois, Launch passe à 629 et Premium à 899. Et la bonne nouvelle, c'est l'offre spéciale de fin d'année, slide suivante.");

  // ---------- 14b. OFFRE SPECIALE NOUVEAU-MEXIQUE
  s = pres.addSlide({ masterName: 'DARK', sectionTitle: 'Offres et commande' });
  T(s, 'Offre spéciale fin d’année : Nouveau-Mexique');
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.5, y: 1.15, w: 4.6, h: 0.42, fill: { color: GOLD }, line: { color: GOLD }, rectRadius: 0.21 });
  txt(s, 'Jusqu’au 31 décembre 2026 seulement', { x: 0.5, y: 1.15, w: 4.6, h: 0.42, fontSize: 14, bold: true, color: NAVY, align: 'center', valign: 'middle' });
  const nmo = [
    ['Ultimate', '399 €', '499 €', 'Économisez 100 €', 'Payée en une fois', false],
    ['Ultimate Launch', '549 €', '699 €', 'Économisez 150 €', 'Avec votre boutique ou Shopify · en une fois', true],
    ['Premium', '799 €', '999 €', 'Économisez 200 €', '719 € en une fois, ou 400 € + 399 €', false],
  ];
  for (let i = 0; i < 3; i++) {
    const x = 0.5 + i * 3.07, hi = nmo[i][5];
    card(s, x, 1.8, 2.86, 2.45, hi ? 'FFFFFF' : '17284A', 'Offre NM ' + nmo[i][0]);
    txt(s, nmo[i][0] + ' Nouveau-Mexique', { x: x + 0.22, y: 1.95, w: 2.45, h: 0.55, fontSize: 14, bold: true, color: hi ? DGOLD : GOLD });
    txt(s, [{ text: nmo[i][1] + '  ', options: { fontSize: 36, bold: true, color: hi ? NAVY : 'FFFFFF' } }, { text: nmo[i][2], options: { fontSize: 16, strike: 'sngStrike', color: hi ? MUTED : 'A9B2C3' } }],
      { x: x + 0.22, y: 2.5, w: 2.5, h: 0.65, valign: 'middle' });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + 0.22, y: 3.22, w: 1.75, h: 0.32, fill: { color: hi ? NAVY : GOLD }, line: { color: hi ? NAVY : GOLD }, rectRadius: 0.16 });
    txt(s, nmo[i][3], { x: x + 0.22, y: 3.22, w: 1.75, h: 0.32, fontSize: 11, bold: true, color: hi ? GOLD : NAVY, align: 'center', valign: 'middle' });
    txt(s, nmo[i][4], { x: x + 0.22, y: 3.62, w: 2.45, h: 0.55, fontSize: 12, color: hi ? MUTED : 'D7DCE6' });
  }
  txt(s, [{ text: 'Même contenu que les formules du Wyoming ', options: { bold: true, color: 'FFFFFF' } },
          { text: '+ pas de rapport annuel à déposer au Nouveau-Mexique + Ma compta offerte 12 mois', options: { color: 'D7DCE6' } }],
    { x: 0.5, y: 4.45, w: 9.0, h: 0.55, fontSize: 13, valign: 'middle' });
  s.addNotes("Et l'offre spéciale de fin d'année, valable uniquement jusqu'au 31 décembre : les mêmes formules, créées au Nouveau-Mexique, à prix réduit. Ultimate à 399 euros au lieu de 499, Ultimate Launch avec la boutique ou Shopify à 549 euros au lieu de 699, et Premium à 799 euros au lieu de 999, ou même 719 euros si vous payez en une fois. Au Nouveau-Mexique, en plus, il n'y a pas de rapport annuel à déposer. Ne laissez pas passer la date !");

  // ---------- 15. COMMANDER
  s = pres.addSlide({ masterName: 'DARK', sectionTitle: 'Offres et commande' });
  T(s, 'Commander avec le lien de Katia');
  card(s, 0.5, 1.25, 2.9, 3.75, 'FFFFFF', 'QR code');
  s.addImage({ path: IMG + 'qr.png', x: 0.75, y: 1.45, w: 2.4, h: 2.4, objectName: 'QR code commande' });
  txt(s, 'Scannez pour commander', { x: 0.5, y: 3.95, w: 2.9, h: 0.3, fontSize: 13, bold: true, align: 'center' });
  txt(s, 'llcfacile.com/commander?code=KATIA-JWJY', { x: 0.55, y: 4.3, w: 2.8, h: 0.5, fontSize: 10, color: DGOLD, bold: true, align: 'center' });
  const cmd = ['Ouvrez le lien de Katia (ou scannez le code)', 'Choisissez votre formule', 'Envoyez votre pièce d’identité et payez en ligne, en toute sécurité', 'On s’occupe de tout, et on vous suit 6 mois'];
  for (let i = 0; i < 4; i++) {
    const y = 1.3 + i * 0.78;
    s.addShape(pres.shapes.OVAL, { x: 3.8, y, w: 0.5, h: 0.5, fill: { color: GOLD }, line: { color: GOLD } });
    txt(s, String(i + 1), { x: 3.8, y, w: 0.5, h: 0.5, fontSize: 16, bold: true, color: NAVY, align: 'center', valign: 'middle' });
    txt(s, cmd[i], { x: 4.5, y: y - 0.05, w: 5.0, h: 0.6, fontSize: 14, bold: true, color: 'FFFFFF', valign: 'middle' });
  }
  await circIcon(s, 3.8, 4.45, 0.5, 'FaWhatsapp', '25D366', 'FFFFFF');
  txt(s, 'WhatsApp France +33 7 80 80 31 30 · Maroc +212 6 63 28 51 19', { x: 4.5, y: 4.45, w: 5.0, h: 0.5, fontSize: 13, color: 'D7DCE6', valign: 'middle' });
  s.addNotes("Pour commander, passez par le lien de Katia ou scannez ce code : llcfacile.com/commander, code KATIA-JWJY. Vous choisissez votre formule, vous envoyez votre pièce d'identité, vous payez en ligne de façon sécurisée, et on s'occupe de tout. Une question ? WhatsApp, on répond en français.");

  // ---------- 16. QUESTIONS
  s = pres.addSlide({ masterName: 'COVER', sectionTitle: 'Offres et commande' });
  s.addShape(pres.shapes.OVAL, { x: 5.9, y: 0.45, w: 4.6, h: 4.6, fill: { color: '17284A' }, line: { color: GOLD, width: 2 } });
  s.addImage({ path: IMG + 'sarah-pied.png', x: 6.95, y: 0.3, w: 1.78, h: 5.28, objectName: 'Sarah' });
  txt(s, 'Vos questions ?', { x: 0.6, y: 0.8, w: 5.3, h: 1.0, fontSize: 44, bold: true, color: 'FFFFFF' });
  txt(s, 'On répond à tout, en direct.', { x: 0.6, y: 1.8, w: 5.3, h: 0.45, fontSize: 18, color: GOLD });
  const rec = [['FaCalendarAlt', 'Offre Nouveau-Mexique : jusqu’au 31 décembre'], ['FaGift', 'Ma compta offerte 12 mois : jusqu’au 9 mars 2027'], ['FaTag', 'Votre code : KATIA-JWJY']];
  for (let i = 0; i < 3; i++) {
    const y = 2.6 + i * 0.7;
    await circIcon(s, 0.6, y, 0.5, rec[i][0], GOLD, NAVY);
    txt(s, rec[i][1], { x: 1.3, y, w: 4.6, h: 0.5, fontSize: 15, bold: true, color: 'FFFFFF', valign: 'middle' });
  }
  s.addNotes("C'est à vous ! Posez toutes vos questions dans le chat, on répond à tout. Rappel : l'offre Nouveau-Mexique s'arrête le 31 décembre, Ma compta est offerte pour toute commande jusqu'au 9 mars, et n'oubliez pas le code KATIA-JWJY.");

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log('ok', OUT);
})().catch(e => { console.error(e); process.exit(1); });
