"""Modèle de site pour conciergeries et agences (22 déc. 2026, demandé par Sandra). Tout ce qui change d'un client à l'autre est ICI.
Chaque texte = (français, darija, anglais). DEMO = True : bandeau « site modèle », noindex, aucun envoi, aucun paiement."""
DEMO = True
BASE = "/modele-conciergerie"
SITE = "https://llcfacile.com"
MARQUE = "Atlas Clés"
VILLE = ("Marrakech", "مراكش", "Marrakech")
EUR = 10.8  # 1 € en dirhams (affichage)
WA_VENTE = "212663285119"  # bouton « Je veux ce site » (LLC Facile, Maroc)

PIECES = dict(
 piscine=("Piscine", "البيسين", "Pool"), jardin=("Jardin", "الجردة", "Garden"), salon=("Salon", "الصالون", "Living room"),
 repas=("Salle à manger", "بيت الماكلة", "Dining room"), cuisine=("Cuisine", "الكوزينة", "Kitchen"), chambre=("Chambre", "بيت النعاس", "Bedroom"),
 sdb=("Salle de bain", "الحمام", "Bathroom"), terrasse=("Terrasse", "التيراس", "Terrace"), billard=("Billard", "البيار", "Pool table"))
EQUIP = dict(
 piscine=("Piscine privée", "بيسين خاص", "Private pool"), jardin=("Jardin", "جردة", "Garden"), terrasse=("Terrasse", "تيراس", "Terrace"),
 billard=("Billard", "بيار", "Pool table"), wifi=("Wifi", "ويفي", "Wifi"), clim=("Climatisation", "كليماتيزور", "Air conditioning"),
 cuisine=("Cuisine équipée", "كوزينة مجهزة", "Equipped kitchen"), lavelinge=("Lave-linge", "ماكينة الصابون", "Washing machine"),
 parking=("Parking", "باركينغ", "Parking"), tv=("Télévision", "تلفازة", "TV"))
QUARTIERS = dict(
 gueliz=dict(slug=("gueliz", "gueliz", "gueliz"), n=("Guéliz", "ڭليز", "Gueliz"),
  t=("Loger à Guéliz", "تسكن فڭليز", "Stay in Gueliz"),
  d=("Le quartier moderne de Marrakech : cafés, boutiques, galeries et gare à deux pas. On fait tout à pied, et la médina est à quelques minutes en taxi.",
     "الحي العصري ديال مراكش: القهاوي، الحوانت، الڭاليريات ولاڭار حداك. كتدير كلشي على رجليك، والمدينة القديمة غير دقايق بالطاكسي.",
     "The modern side of Marrakech: cafés, shops, galleries and the train station nearby. Everything is walkable, and the medina is a few minutes away by taxi."),
  p=[("Pour qui ?", "لمن؟", "Who is it for?"), ("Les couples, les voyages d'affaires et ceux qui aiment sortir le soir sans prendre la voiture.", "الكوبلات، اللي جايين للخدمة، واللي كيبغيو يخرجو بالليل بلا طوموبيل.", "Couples, business trips, and anyone who likes an evening out without a car.")]),
 agdal=dict(slug=("agdal-mohammed-vi", "agdal-mohammed-vi", "agdal-mohammed-vi"), n=("Agdal et Mohammed VI", "أڭدال ومحمد السادس", "Agdal and Mohammed VI"),
  t=("Loger à l'Agdal et avenue Mohammed VI", "تسكن فأڭدال وشارع محمد السادس", "Stay in Agdal and Mohammed VI"),
  d=("De l'espace, des jardins et des piscines, avec l'Atlas à l'horizon. Le calme pour dormir, et la ville reste proche en voiture.",
     "الوسع، الجرادي والبيسينات، والأطلس قدامك. الهدوء باش تنعس، والمدينة قريبة بالطوموبيل.",
     "Space, gardens and pools, with the Atlas on the horizon. Quiet nights, and the city is still a short drive away."),
  p=[("Pour qui ?", "لمن؟", "Who is it for?"), ("Les familles et les groupes d'amis qui veulent une piscine, un jardin et de la place pour tout le monde.", "العائلات والصحاب اللي بغاو بيسين، جردة وبلاصة لكلشي.", "Families and groups of friends who want a pool, a garden and room for everyone.")]))
LOGEMENTS = [
 dict(slug="villa-atlas", c="#22458F", q="agdal", prix=3200, menage=500, pers=10, ch=5, sdb=5, m2=450, min=2, eq="piscine jardin terrasse billard wifi clim cuisine lavelinge parking tv".split(),
  ph="piscine billard repas cuisine chambre chambre sdb jardin".split(), n=("Villa Atlas", "فيلا الأطلس", "Villa Atlas"),
  a=("Pour dix, avec billard et piscine éclairée", "لعشرة ديال الناس، بالبيار وبيسين مضوي", "Sleeps ten, with a pool table and a lit pool"),
  d=("La maison des grandes tablées. Cinq suites, un billard, une cuisine ouverte et un jardin éclairé la nuit. Les enfants ont de la place, les adultes aussi.",
     "دار اللمة الكبيرة. خمسة ديال السويتات، بيار، كوزينة محلولة وجردة مضوية بالليل. الدراري عندهم فين يلعبو، والكبار تا هوما.",
     "The house for big gatherings. Five suites, a pool table, an open kitchen and a garden lit at night. Room for the children, and for the grown-ups too.")),
 dict(slug="duplex-menthe", c="#14724F", q="gueliz", prix=1300, menage=250, pers=4, ch=2, sdb=2, m2=140, min=2, eq="piscine terrasse wifi clim cuisine lavelinge tv".split(),
  ph="piscine salon salon repas cuisine chambre sdb".split(), n=("Duplex Menthe", "دوبليكس النعناع", "Duplex Menthe"),
  a=("Une piscine privée en plein Guéliz", "بيسين خاص فوسط ڭليز", "A private pool in the heart of Gueliz"),
  d=("Rare en centre-ville : un patio avec sa propre piscine, à l'abri des regards. Le salon s'ouvre en grand sur l'eau, les chambres sont à l'étage, et les cafés de Guéliz sont au coin de la rue.",
     "حاجة قليلة فوسط المدينة: باسيو بالبيسين ديالو، بعيد على العينين. الصالون كيتحل على الما، البيوت فالطبقة الفوقانية، والقهاوي ديال ڭليز فالقنت.",
     "Rare in the city centre: a patio with its own pool, hidden from view. The living room opens wide onto the water, bedrooms are upstairs, and Gueliz's cafés are around the corner.")),
 dict(slug="villa-safran", c="#B97A06", q="agdal", prix=2400, menage=400, pers=8, ch=4, sdb=4, m2=320, min=2, eq="piscine jardin terrasse wifi clim cuisine lavelinge parking tv".split(),
  ph="piscine piscine salon repas chambre chambre chambre sdb".split(), n=("Villa Safran", "فيلا الزعفران", "Villa Safran"),
  a=("Quatre chambres autour d'une piscine émeraude", "أربع بيوت ضايرين ببيسين خضرا", "Four bedrooms around an emerald pool"),
  d=("Une villa claire et contemporaine, ouverte sur le jardin. Le salon donne sur la piscine, la table accueille huit personnes et chaque chambre a sa salle de bain. Le soir, on dîne dehors, au calme.",
     "فيلا مضوية وعصرية، محلولة على الجردة. الصالون كيطل على البيسين، الطبلة كتهز ثمنية ديال الناس وكل بيت عندو الحمام ديالو. فالعشية كتعشاو برا، فالهدوء.",
     "A bright, contemporary villa that opens onto the garden. The living room looks over the pool, the table seats eight and every bedroom has its own bathroom. In the evening, dinner is outside, in peace.")),
 dict(slug="appartement-soleil", c="#A8431D", q="gueliz", prix=650, menage=150, pers=3, ch=1, sdb=1, m2=75, min=1, eq="terrasse wifi clim cuisine lavelinge parking tv".split(),
  ph="salon repas cuisine chambre chambre sdb".split(), n=("Appartement Soleil", "شقة الشمس", "Appartement Soleil"),
  a=("Lumineux, à cinq minutes de la gare", "مضوية، خمس دقايق من لاڭار", "Bright, five minutes from the station"),
  d=("Un grand salon baigné de lumière, une vraie cuisine et une chambre douillette. Idéal pour découvrir la ville à pied ou pour travailler quelques jours.",
     "صالون كبير عامر بالضو، كوزينة بصح وبيت نعاس مريح. مزيانة باش تكتاشف المدينة على رجليك ولا تخدم شي يامات.",
     "A large living room full of light, a proper kitchen and a cosy bedroom. Ideal for exploring the city on foot or working for a few days.")),
 dict(slug="appartement-jardin", c="#4A6B1F", q="agdal", prix=800, menage=200, pers=5, ch=2, sdb=2, m2=110, min=2, eq="jardin terrasse wifi clim cuisine lavelinge parking tv".split(),
  ph="terrasse jardin repas chambre chambre cuisine".split(), n=("Appartement du Jardin", "شقة الجردة", "Appartement du Jardin"),
  a=("De plain-pied sur la pelouse", "محلولة نيشان على الڭازون", "Opens straight onto the lawn"),
  d=("On sort du salon et on est dans l'herbe. Deux chambres, une terrasse meublée et une résidence calme où les enfants peuvent courir.",
     "كتخرج من الصالون وكتلقا راسك فالڭازون. جوج بيوت، تيراس مفرشة وإقامة هادية فين الدراري يقدرو يجريو.",
     "Step out of the living room and you are on the grass. Two bedrooms, a furnished terrace and a quiet residence where children can run around.")),
 dict(slug="appartement-terrasse", c="#7A3466", q="gueliz", prix=700, menage=150, pers=2, ch=1, sdb=1, m2=70, min=1, eq="terrasse wifi clim cuisine tv".split(),
  ph="repas terrasse chambre chambre sdb".split(), n=("Appartement Terrasse", "شقة التيراس", "Appartement Terrasse"),
  a=("Le nid à deux, avec balcon au soleil", "العش ديال جوج، ببالكون فالشمس", "A nest for two, with a sunny balcony"),
  d=("Des matières douces, un grand lit et un balcon pour le petit-déjeuner. Le bon choix pour un week-end en amoureux ou un voyage en solo.",
     "ثواب رطبين، ناموسية كبيرة وبالكون للفطور. الاختيار المزيان لويكاند ديال جوج ولا سفر بوحدك.",
     "Soft textures, a big bed and a balcony for breakfast. The right choice for a romantic weekend or a solo trip.")),
]
EXTRAS = [("navette", 200, "sejour", ("Transfert depuis l'aéroport", "النقل من المطار", "Airport transfer"), ("par trajet, jusqu'à 4 personnes", "للرحلة، حتى ل4 ديال الناس", "per trip, up to 4 people")),
 ("ptitdej", 60, "pers_nuit", ("Petit-déjeuner marocain", "فطور مغربي", "Moroccan breakfast"), ("par personne et par jour", "لكل واحد فالنهار", "per person per day")),
 ("menage", 250, "sejour", ("Ménage pendant le séjour", "تنظيف وسط الإقامة", "Mid-stay cleaning"), ("un passage", "مرة وحدة", "one visit"))]
