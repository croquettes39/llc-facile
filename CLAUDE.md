# LLC Facile – llcfacile.com

Site statique (HTML pur) qui vend l'accompagnement à la création de LLC au Wyoming pour les francophones (Maroc, France, Europe).
Déployé par Vercel à chaque push sur `main`. Pour toute modification, suivre le skill `modifications-llcfacile`.

## Pages générées (3 langues)
- Les pages Accueil, Avantages, Comment ça marche, Tarifs, FAQ et Commander existent en français (racine), darija (`/ar/`, RTL) et anglais (`/en/`).
- **Ne pas les modifier à la main** : changer le texte dans `tools/content_fr.py`, `tools/content_ar.py`, `tools/content_en.py` (toujours les trois), la structure dans `tools/build.py`, puis lancer `python3 tools/build.py` (régénère aussi `sitemap.xml`).
- Prix (EUR, MAD, CHF — MAD et CHF = conversions arrondies, indicatives ; Stripe encaisse en euros) : constantes `PRICES`, `ITIN`, `RENEW` dans `tools/build.py` ET dans `supabase/functions/llcfacile-commande/index.ts` (le serveur recalcule le montant).
- Styles et scripts partagés : `assets/site.css`, `assets/site.js`. Après un changement, monter `?v=N` dans `tools/build.py`.

## Pages écrites à la main (français uniquement)
- `cgv.html`, `mentions-legales.html`, `confidentialite.html`. Les zones `<span class="ph">[…]</span>` attendent des infos d'Angélica : ne jamais les inventer.

## Formulaire de commande
- Envoie vers la fonction Supabase `llcfacile-commande` (projet `gbdjiczesmhhsrqhvrgj`, schéma `llcfacile`, table `commandes`, bucket privé `llcfacile-documents`). Ne jamais toucher au schéma `public` ni à `sovereignlife`.
- Paiement : la fonction renvoie un lien Stripe Payment Link lu dans ses secrets `STRIPE_LINK_BASIC`, `STRIPE_LINK_ULTIMATE`, `STRIPE_LINK_ULTIMATE_LAUNCH` ; l'option ITIN a son propre lien `STRIPE_LINK_ITIN` (second bouton de paiement). Les liens sont aussi écrits dans la constante `LINKS` de la fonction. Sans lien, le client est invité à attendre le lien sur WhatsApp.
- Après l'envoi du formulaire (commander et finaliser), le client est redirigé directement vers Stripe, sauf s'il a l'option ITIN (deux paiements : il reste sur la page avec les deux boutons).
- Page **paiements** (`/paiements`, `/ar/paiements`, `/en/payments` ; `p_services` + `SV` dans `tools/build.py`, non indexée, hors menu) : maintenance annuelle des années suivantes (`LINK_RENEW`), ITIN seul (`LINK_ITIN`), options comptables via WhatsApp. Pas de `client_reference_id` sur ces liens (le webhook marquerait la formule payée) : le client envoie son numéro de dossier sur WhatsApp.
- Maintenance annuelle (290 €, paiement ponctuel, pas d'abonnement) : https://buy.stripe.com/4gMeVf3sh2Ys4HWePM5J60t — envoyé chaque année par Angélica, hors formulaire ; aussi cité par Léa.

## Confirmation de paiement
- Fonction Supabase `llcfacile-stripe` = webhook Stripe (`checkout.session.completed`) : ne traite que les paiements dont `client_reference_id` commence par `LLC-` (le compte Stripe est partagé avec d'autres activités). Marque la commande `payee` (ou `itin_paye_le`), journalise dans `llcfacile.paiements`, envoie au client l'e-mail de confirmation (fr/ar/en) avec le guide PDF `documents/guide-client-llc-facile.pdf`, et prévient `NOTIFY_EMAIL` (défaut contact@llcfacile.com).
- Secrets : `STRIPE_WEBHOOK_SECRET`, `SMTP_PASS` (boîte contact@llcfacile.com chez LWS ; `SMTP_HOST` défaut mail.llcfacile.com, port 465).
- Le guide client se régénère depuis `tools/guide/` (guide.html + make_pdf.py, Playwright ; adapter les chemins) : en cas de changement de formule ou de délai, le mettre à jour aussi.

## Panel admin (llcfacile.com/admin)
- `admin/index.html`, `admin/admin.js`, `admin/admin.css` (page non indexée). Connexion Supabase Auth (projet partagé avec Sundarly) ; accès réservé aux e-mails de `llcfacile.admins` (contact@llcfacile.com).
- Fonction `llcfacile-admin` (verify_jwt) : liste, dossier, étapes cochées (`llcfacile.etapes`), suivi (statut, nom retenu, EIN, date de création, notes), liens signés vers les fichiers, dépôt de livrables (`<ref>/livrables/`), messages, questions à Léa.
- Les démarches par formule (`STEPS`) et les messages WhatsApp pré-écrits (`WA`, fr + darija) sont dans `admin/admin.js`.
- Onglet **Démarches LLC** (`#demarches`, section statique `v-demarches` dans `admin/index.html`) : création pas à pas avec liens et prix (méthode la moins chère : agent enregistré à 25 $/an chez wyomingagents.com + Articles of Organization sur WyoBiz 100 $ + 2,4 % ; alternative Northwest 39 $ + État), obligations annuelles, contacts (Secrétariat d'État, IRS EIN, IRS 5472). Prix relevés le 2 déc. 2026. L'étape `depot` des dossiers (`STEPS`) renvoie vers cette méthode (lien `wyagent`).
- Onglet **Contrats** (`#contrats`, `loadContrats()`) : chaque apporteur avec son badge « Contrat déposé / à déposer », ses contrats (fichiers dont le nom contient contrat/avenant/fin-de) et un bouton « Déposer le contrat signé » (même dépôt que la fiche). Modèle : contrat type.
- Robots : `vercel.json` envoie `X-Robots-Tag: noindex` (et `no-store`) sur `/admin/*`, `/espace-apporteur` et les pages finaliser ; `robots.txt` les interdit aussi.
- Onglet **Documents** (`#documents`, `loadDocs()` dans `admin/admin.js`) : tous les documents au même endroit — brochures clients, guide client, modèles apporteurs (contrat type, dossier, script Tunisie, Excel) et, pour chaque apporteur, les documents déposés dans sa fiche (contrats personnalisés…). Tout nouveau document utile à Angélica doit y être ajouté.
- Brochures clients (2 pages, noir et or) : sources `tools/brochure/brochure-maroc-mad.html` (dirhams, WhatsApp Maroc seul) et `tools/brochure/brochure-europe-eur.html` (euros, deux numéros) -> `admin/documents/Brochure-LLC-Facile-Maroc-MAD.pdf` / `-Europe-EUR.pdf` (`google-chrome --headless --no-pdf-header-footer --print-to-pdf=…`). À mettre à jour avec les prix.
- Procédure interne de A à Z (création, EIN, banque, Stripe, ITIN, obligations annuelles, contacts, coûts réels ; relevés du 2 déc. 2026) : `tools/brochure/procedure-a-z.html` -> `admin/documents/Procedure-creation-LLC-A-a-Z.pdf` (Documents → Procédures). À revérifier si les frais ou numéros officiels changent.
- Fiche de renseignements client (2 pages, mêmes champs que /commander) : `tools/brochure/fiche-renseignements.html` -> `admin/documents/Fiche-renseignements-LLC-Facile.pdf` (onglet Documents). À mettre à jour avec les prix ou les champs du formulaire.

## Statistiques (llcfacile.com/admin#stats)
- Mesure d'audience maison, anonyme : `assets/site.js` (fin du fichier) envoie page vue / présence toutes les 25 s / départ (sendBeacon) vers la fonction `llcfacile-stats` -> tables `llcfacile.visites` et `llcfacile.presence`. Pays = code pays Vercel via `api/geo.js` (repli : fuseau horaire), pas d'IP stockée. Actif seulement sur llcfacile.com et *.vercel.app.
- Action `stats` de `llcfacile-admin` (période 1/7/30/90 j, heure du Maroc) ; vue « Statistiques » dans `admin/admin.js` (en ligne maintenant rafraîchi toutes les 15 s).
- Politique de confidentialité mise à jour en conséquence (conservation 13 mois max).

## Contact et assistante
- Page Contact (3 langues) + boutons flottants WhatsApp et « Léa » sur toutes les pages (`chat_widget` dans `tools/build.py`, logique dans `assets/site.js`).
- Léa répond **sans IA externe** (choix d'Angélica) : base de réponses fr / darija / en dans `assets/lea.js` (sujets + mots-clés). **À mettre à jour avec les prix, délais ou formules.** Question hors base -> renvoi vers WhatsApp Maroc. Sujets `rapatrier` (retour de l'argent, sous-traitance) et `tunisie` (règles de change, comptable partenaire en Tunisie).
- Fonction Supabase `llcfacile-contact` : `type: "message"` -> table `llcfacile.messages` ; `type: "chat_log"` -> journal des questions/réponses de Léa dans `llcfacile.chat` (visible dans l'admin). L'ancien `type: "chat"` (Claude, secret `ANTHROPIC_API_KEY`) existe encore mais n'est plus appelé par le site.
- Voix : synthèse vocale du navigateur, voix féminine choisie automatiquement ; dictée par micro si le navigateur le permet.

## Règles
- Ne jamais promettre : 0 impôt / optimisation fiscale, Shopify Payments inclus, ouverture de compte ou ITIN garantis.
- **LLC anonyme (argument central, demandé par Angélica)** : utiliser le mot « anonyme » bien en vue, toujours au sens « anonyme vis-à-vis du public » (nom absent du registre public du Wyoming, agent enregistré à la place, pas de BOI FinCEN depuis août 2026), avec la petite mention que l'IRS, la banque et Stripe connaissent l'identité. Ne jamais écrire « société anonyme » (= SA en droit français). Présent sur : bandeau `privacy_band()` (accueil, avantages, comment ça marche, tarifs), encadré du formulaire de commande, coche du hero, FAQ, Léa (`id: 'anonyme'`), brochures, fiche de renseignements, scripts d'appel (kit + Tunisie) et dossier apporteur. Textes : clé `privacy` dans `tools/content_*.py`.

## Apporteurs d'affaires (espace, commissions, documents)
- **Espace apporteur** `llcfacile.com/espace-apporteur` (FR, noindex ; `p_partner_space` dans `tools/build.py`, logique `assets/apporteur.js`) : connexion code + mot de passe, inscription d'un client pendant l'appel, suivi des clients, commissions, documents, lien personnel `llcfacile.com/commander?code=CODE`.
- **Page client « finaliser »** `/finaliser`, `/ar/finaliser`, `/en/finalize` (`p_finalize`, `assets/finaliser.js`) : le client ouvert par un apporteur vérifie son dossier, ajoute adresse + passeport, accepte les CGV, puis reçoit les liens Stripe. Lien = `?r=<référence>&t=<jeton_client>`.
- Fonction Supabase `llcfacile-apporteur` (verify_jwt **false**, authentification maison) : `connexion`, `deconnexion`, `tableau`, `inscrire`, `renvoyer` (en-tête `x-jeton`) ; `dossier_client` et envoi multipart `finaliser` pour le client. E-mail au client avec le lien (fr/ar/en) + notification à `NOTIFY_EMAIL`.
- Tables (schéma `llcfacile`) : `apporteurs` (code unique, barème `commissions` en DH par formule, mot de passe PBKDF2 `mdp_hash`/`mdp_sel`, blocage 15 min après 5 erreurs), `apporteur_sessions` (jetons hachés, 30 jours), `commissions` (une ligne par contrat payé : `formule` / `itin`, statut `due` / `payee` / `annulee`, `echeance`). `commandes` a en plus `apporteur_id`, `source` (`site`, `site_code`, `apporteur`), `jeton_client`, `finalise_le` ; `adresse` peut être vide tant que le client n'a pas finalisé.
- Commission : créée par le webhook `llcfacile-stripe` au paiement ; échéance = `llcfacile.prochaine_echeance(date_debut, payé_le)` = première date « début + 15 j × n » au moins 14 jours après le paiement. L'apporteur reçoit un e-mail. Commande annulée -> commissions dues annulées.
- **Candidatures** : page `/devenir-apporteur` (FR, `p_apply` dans `tools/build.py`, logique `assets/candidature.js`), bouton « Je veux devenir apporteur d'affaires » sur `/apporteurs` ; lien « Devenir apporteur » dans le menu du haut (FR). Fonction Supabase `llcfacile-candidature` (verify_jwt false, pot de miel, 5 envois/h/IP) -> table `llcfacile.candidatures` + pièce d'identité recto/verso dans `llcfacile-documents/candidatures/<id>/`, e-mail à `NOTIFY_EMAIL` et accusé de réception au candidat. Admin `#candidatures` / `#cand/<id>` (actions `cand_liste`, `cand_detail`, `cand_maj`, `cand_accepter`) : « Accepter et créer l'apporteur » crée l'apporteur avec ses infos, copie la pièce dans `apporteurs/<id>/` et affiche code + mot de passe. Ne jamais écrire « recruter / recrutement » : partenaire indépendant.
- Formulaire public : champ facultatif `code_apporteur` (pré-rempli par `?code=` et mémorisé) ; code inconnu -> note interne.
- Admin `#apporteurs` / `#ap/<id>` : créer un apporteur (code + mot de passe générés, affichés une seule fois avec un message à copier), barème, nouveau mot de passe, désactiver, commissions (montant, échéance, payée/annulée), documents déposés dans `llcfacile-documents/apporteurs/<id>/` (visibles dans son espace). Dans un dossier client : choisir / changer l'apporteur.
- Barème par défaut : Basic 750 DH, Ultimate 1 700 DH, Ultimate Launch 2 600 DH, ITIN 0 (à fixer par Angélica quand elle connaît son coût réel ITIN).
- **Documents PDF** : `python3 tools/apporteurs/generer.py <contrat|kit|releve|note|avenant|fin|attestation|tout> fiche.json` (modèle : `tools/apporteurs/exemple-apporteur.json`) -> `sortie/apporteurs/…` (ignoré par git). Contrat déjà signé par la Société : ajouter `"signe_societe": true` et `"date_signature"` dans la fiche -> « Lu et approuvé, le … », signature « S. Chiha » (Sandra Chiha, responsable) et cachet rond bleu (Sovereignlife Immo SARL, ICE, RC, LLC Facile) sur la page de signature et l'annexe. Génériques : `generer.py type` (contrat type de l'admin), `generer.py dossier` (PDF de la page /apporteurs) et `generer.py tunisie` (script d'appel Tunisie -> `admin/documents/Script-appel-Tunisie.pdf`), `generer.py maroc` (-> `admin/documents/Script-appel-Maroc.pdf`) et `generer.py europe` (-> `admin/documents/Script-appel-France-Europe.pdf`). Les prix viennent de `tools/build.py`.

## Prospection (listes de contacts pour les apporteurs : France, Maroc, Tunisie)
- Registre des contacts déjà donnés : table `llcfacile.prospects` (`telephone_norm` et `place_id` uniques, `lot`, `categorie`, `email`, `statut`). **Toujours l'interroger avant de fournir une nouvelle liste** et y insérer chaque lot livré, pour ne jamais redonner les mêmes contacts.
- `tools/prospection/trouver_emails.mjs` : retrouve site officiel + e-mail (à lancer dans un sandbox Vercel, Supabase et le web étant injoignables depuis le terminal).
- `tools/prospection/excel.py lot.json sortie.xlsx "Ville"` : fichier Excel au format standard (téléphone, type de numéro, lien WhatsApp, e-mail, suivi d'appel, résumé, mode d'emploi).
