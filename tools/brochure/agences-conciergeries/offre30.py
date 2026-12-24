"""Offre -30 % agences immobilières et conciergeries (24 déc. 2026, demandée par Sandra) : prix et textes, 3 langues. Partagé par make_30.py et tools/build.py.
Prix = prix affiché x 0,7, en une fois, non cumulable. À changer ici seulement."""
# clé : (ancien €, ancien DH, ancien CHF, nouveau €, nouveau DH, nouveau CHF)
PRIX30 = {
 "wy": {"ultimate": (499, 5390, 479, 349, 3770, 335), "ultimate_launch": (699, 7590, 669, 489, 5310, 468), "premium": (999, 10850, 959, 699, 7590, 671)},
 "nm": {"ultimate": (399, 4310, 385, 279, 3020, 269), "ultimate_launch": (549, 5930, 525, 384, 4150, 367), "premium": (799, 8630, 765, 559, 6040, 535)},
}
NOMS = {"ultimate": "Ultimate", "ultimate_launch": "Ultimate Launch", "premium": "Premium"}
O = {
 "fr": dict(tag="Offre réservée aux agences immobilières et aux conciergeries", big="-30 % sur toutes nos offres", t="Vos prix : 30 % de moins sur toutes les offres",
  p="Choisissez l'État de votre société, puis votre formule. Tous les prix comprennent les frais d'État.", wy="Wyoming", nm="Nouveau-Mexique", wyp="Une déclaration annuelle auprès de l'État", nmp="Aucune déclaration annuelle auprès de l'État. Prix valables jusqu'au 31 décembre 2026", au="au lieu de", rec="Recommandée",
  d={"ultimate": "Votre société américaine, son adresse et son numéro pendant 12 mois, l'ouverture de vos comptes pro.", "ultimate_launch": "Tout Ultimate, plus l'application Gestion Conciergerie 1 an, votre site de réservation et Sundarly à 0 % pendant 1 an.", "premium": "Tout Ultimate Launch, plus la comptabilité et la déclaration fédérale de la 1re année, faites pour vous."},
  n="Prix en euros, payés en une fois. Les montants en dirhams sont indicatifs. Remise non cumulable avec une autre remise. L'application est offerte pour toute commande avant le 1er avril 2027, ensuite c'est un abonnement annuel.",
  phrase="Avec 50 000 DH de recettes par mois et la moitié en direct, Ultimate Launch à 489 € est couvert en moins de 2 mois.", sund="Sur toutes vos réservations Sundarly, avec Ultimate Launch ou Premium.",
  h1="Tout votre métier dans une seule application", lead="Vos logements, votre équipe, vos réservations, vos contrats et l'argent des propriétaires. Avec votre site de réservation et votre société américaine.",
  des="dès", a2h="Vos contrats, votre équipe, votre argent", a2p="Moins de papiers, moins d'appels, et des propriétaires qui voient tout votre travail.", fin="Profitez de vos -30 %", fin2="Écrivez-nous pour recevoir votre lien de paiement à -30 %",
  st=[("Écrivez à votre contact", "Dites combien de logements vous gérez, ou voulez gérer."), ("Recevez votre lien", "Votre lien de paiement au prix réduit, et la liste des informations à donner."), ("Nous créons tout", "Votre société, vos comptes, votre site et vos accès à l'application.")]),
 "ar": dict(tag="عرض خاص بوكالات العقار وشركات تسيير الديور", big="تخفيض 30 % على كاع العروض", t="الأثمنة ديالكم: 30 % أقل على كاع العروض",
  p="اختار الولاية ديال الشركة، ومن بعد العرض. مصاريف الولاية داخلة فكاع الأثمنة.", wy="وايومينغ", nm="نيو مكسيكو", wyp="تصريح سنوي واحد عند الولاية", nmp="بلا تصريح سنوي عند الولاية. الأثمنة صالحة حتى ل 31 دجنبر 2026", au="فبلاصة", rec="كننصحو بيها",
  d={"ultimate": "الشركة الأمريكية ديالك، العنوان والنمرة لمدة 12 شهر، وفتح الحسابات المهنية.", "ultimate_launch": "كلشي اللي ف Ultimate، وزيد عليه تطبيق Gestion Conciergerie لمدة عام، موقع الحجز ديالك و Sundarly ب 0 % لمدة عام.", "premium": "كلشي اللي ف Ultimate Launch، وزيد عليه المحاسبة والتصريح الفيدرالي ديال العام الأول، كنديروهم عليك."},
  n="الأثمنة بالأورو، كيتخلصو مرة وحدة. المبالغ بالدرهم تقريبية. التخفيض ما كيتجمعش مع تخفيض آخر. التطبيق هدية لأي طلب قبل 1 أبريل 2027، ومن بعد اشتراك سنوي.",
  phrase="ب 50 000 درهم فالشهر ونص الحجوزات مباشر، Ultimate Launch ب 489 € كترجع ليك فلوسها فأقل من شهرين.", sund="على كاع الحجوزات ديالك ف Sundarly، مع Ultimate Launch ولا Premium.",
  h1="الخدمة ديالك كاملة فتطبيق واحد", lead="الديور، الفريق، الحجوزات، العقود وفلوس الملاك. مع موقع الحجز ديالك والشركة الأمريكية ديالك.",
  des="ابتداء من", a2h="العقود، الفريق والفلوس ديالك", a2p="وراق أقل، تيليفونات أقل، والملاك كيشوفو الخدمة ديالك كاملة.", fin="استافد من تخفيض 30 %", fin2="كتب لينا باش توصلك الرابط ديال الخلاص بتخفيض 30 %",
  st=[("كتب للشخص اللي كيتواصل معاك", "قول شحال من دار كتسيّر، ولا بغيتي تسيّر."), ("كيوصلك الرابط", "رابط الخلاص بالثمن المخفض، ولائحة المعلومات اللي خاصك تعطي."), ("كنوجدو كلشي", "الشركة، الحسابات، الموقع والدخول ديالك للتطبيق.")]),
 "en": dict(tag="Offer for estate agencies and property managers only", big="30% off all our offers", t="Your prices: 30% off every offer",
  p="Choose the state for your company, then your package. State fees are included in every price.", wy="Wyoming", nm="New Mexico", wyp="One annual report to file with the state", nmp="No annual report to file with the state. Prices valid until 31 December 2026", au="instead of", rec="Recommended",
  d={"ultimate": "Your US company, its address and phone number for 12 months, and the opening of your business accounts.", "ultimate_launch": "Everything in Ultimate, plus the Gestion Conciergerie app for 1 year, your booking site and Sundarly at 0% for 1 year.", "premium": "Everything in Ultimate Launch, plus first-year bookkeeping and federal filing, done for you."},
  n="Prices in euros, paid in one payment. Amounts in dirhams are indicative. Cannot be combined with another discount. The app is free for any order before 1 April 2027, then it is a yearly subscription.",
  phrase="With 50,000 DH of revenue per month and half of it direct, Ultimate Launch at €489 is covered in under 2 months.", sund="On all your Sundarly bookings, with Ultimate Launch or Premium.",
  h1="Your whole business in one app", lead="Your homes, your team, your bookings, your contracts and the owners' money. With your booking site and your US company.",
  des="from", a2h="Your contracts, your team, your money", a2p="Less paperwork, fewer calls, and owners who see all the work you do.", fin="Get your 30% off", fin2="Write to us to receive your payment link with 30% off",
  st=[("Write to your contact", "Say how many homes you manage, or want to manage."), ("Receive your link", "Your payment link at the reduced price, and the list of details to provide."), ("We set everything up", "Your company, your accounts, your site and your app access.")]),
}
# Textes propres au site (page Gestion Conciergerie et bandeau)
SITE30 = {
 "fr": dict(tag="Pour les agences immobilières et les conciergeries", cta="Demander ce prix", wa="Bonjour, j'ai une agence immobilière ou une conciergerie. Je veux l'offre à -30 % : {}.", inclus="Compris avec Ultimate Launch",
  lead="Pour les agences immobilières et les conciergeries : vos logements, votre équipe, vos réservations, vos contrats et l'argent des propriétaires. En français, darija et anglais.",
  a=dict(h="Agences immobilières : vous avez déjà l'essentiel", p="Vous connaissez les propriétaires, vous avez les clés, les équipes et la confiance. L'application vous donne les outils pour gérer aussi la courte durée.",
   c=[("Une nouvelle activité", "Ajoutez la courte durée à la vente et à la location longue durée, avec les propriétaires que vous avez déjà."), ("Une commission qui revient", "Une vente rapporte une fois. La gestion d'un logement rapporte à chaque séjour."), ("Des propriétaires fidèles", "Un relevé clair chaque mois, des photos après chaque ménage : ils voient votre travail."), ("Votre propre site", "Vos logements, vos photos, vos prix. Le voyageur réserve chez vous.")])),
 "ar": dict(tag="لوكالات العقار وشركات تسيير الديور", cta="بغيت هاد الثمن", wa="السلام، عندي وكالة عقارية ولا شركة تسيير الديور. بغيت العرض بتخفيض 30 %: {}.", inclus="داخل مع Ultimate Launch",
  lead="لوكالات العقار وشركات تسيير الديور: الديور، الفريق، الحجوزات، العقود وفلوس الملاك. بالدارجة، الفرنسية والإنجليزية.",
  a=dict(h="وكالات العقار، عندكم ديجا كلشي", p="كتعرفو الملاك، عندكم السوارت، الفريق والثقة. التطبيق كيعطيكم الأدوات باش تسيّرو حتى الكراء القصير.",
   c=[("نشاط جديد", "زيدو الكراء القصير على البيع والكراء الطويل، مع الملاك اللي عندكم ديجا."), ("عمولة كترجع", "البيع كيدخل مرة وحدة. تسيير الدار كيدخل مع كل إقامة."), ("ملاك أوفياء", "كشف واضح كل شهر وتصاور من بعد كل تنظيف: كيشوفو الخدمة ديالكم."), ("موقع ديالكم", "الديور، التصاور والأثمنة ديالكم. الضيف كيحجز عندكم.")])),
 "en": dict(tag="For estate agencies and property managers", cta="Ask for this price", wa="Hello, I run an estate agency or a property management business. I want the 30% off offer: {}.", inclus="Included with Ultimate Launch",
  lead="For estate agencies and property managers: your homes, your team, your bookings, your contracts and the owners' money. In French, Darija and English.",
  a=dict(h="Estate agencies: you already have what matters", p="You know the owners, you have the keys, the teams and the trust. The app gives you the tools to manage short stays too.",
   c=[("A new line of business", "Add short stays to sales and long-term lettings, with the owners you already have."), ("Commission that comes back", "A sale pays once. Managing a home pays on every stay."), ("Loyal owners", "A clear statement every month, photos after every cleaning: they see your work."), ("Your own website", "Your homes, your photos, your prices. The guest books with you.")])),
}
