#!/usr/bin/env python3
"""Fichier Excel de prospection LLC Facile (même format pour tous les lots).

Usage : python3 tools/prospection/excel.py lot.json sortie.xlsx "Paris"
lot.json = [{"cat", "nom", "adresse", "ville", "telephone" (format international), "email", "site"}]
Colonnes : N°, Catégorie, Entreprise, Ville / arrondissement, Adresse, Téléphone, Type de numéro, WhatsApp (lien),
E-mail, Site web, Chercher l'e-mail, + suivi à remplir (Apporteur, Statut, Date d'appel, Notes). Onglets Résumé et Mode d'emploi.
"""
import json, re, sys, urllib.parse
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule

F = "Arial"
STATUTS = ["À appeler", "Pas de réponse", "À rappeler", "Intéressé", "Lien envoyé", "Client", "Pas intéressé", "Ne plus appeler"]


def lieu(adr, ville):
    m = re.search(r"75(\d\d\d) Paris", adr or "")
    if m:
        n = int(m.group(1)); n = 16 if n == 116 else n
        return f"Paris {n}{'er' if n == 1 else 'e'}"
    return ville or ""


def main(src, out, titre):
    rows = json.load(open(src, encoding="utf-8"))
    cats = list(dict.fromkeys(r["cat"] for r in rows))
    rows.sort(key=lambda r: (cats.index(r["cat"]), r["nom"].lower()))
    wb = Workbook(); ws = wb.active; ws.title = f"Prospects {titre}"[:31]
    H = PatternFill("solid", fgColor="0B1A33"); thin = Side(style="thin", color="D9D4C8")
    heads = ["N°", "Catégorie", "Entreprise", "Ville", "Adresse", "Téléphone", "Type de numéro", "WhatsApp (lien)", "E-mail", "Site web", "Chercher l'e-mail", "Apporteur", "Statut", "Date d'appel", "Notes"]
    for c, (h, w) in enumerate(zip(heads, [5, 30, 38, 13, 40, 16, 24, 26, 32, 32, 18, 14, 20, 13, 40]), 1):
        x = ws.cell(1, c, h); x.font = Font(name=F, bold=True, color="FFFFFF"); x.fill = H
        x.alignment = Alignment(vertical="center", wrap_text=True); ws.column_dimensions[x.column_letter].width = w
    for k, r in enumerate(rows, 1):
        d = re.sub(r"\D", "", r["telephone"])
        fr = d.startswith("33")
        nat = "0" + d[2:] if fr else "+" + d
        tel = " ".join(nat[i:i + 2] for i in range(0, len(nat), 2)) if fr else nat
        if d.startswith("216") and len(d) == 11: tel = f"+216 {d[3:5]} {d[5:8]} {d[8:]}"
        mob = d[:3] in ("336", "337") or d[:4] in ("2126", "2127") or (d.startswith("216") and len(d) == 11 and d[3] in "2459")
        ws.append([k, r["cat"], r["nom"], lieu(r.get("adresse"), r.get("ville")), (r.get("adresse") or "").replace(", France", ""), tel,
                   "Mobile (WhatsApp possible)" if mob else "Fixe (appeler)", "Ouvrir WhatsApp" if mob else "", r.get("email") or "",
                   r.get("site") or "", "" if r.get("email") else "Rechercher", "", "À appeler", "", ""])
        row = ws.max_row
        if mob: ws.cell(row, 8).hyperlink = f"https://wa.me/{d}"
        if r.get("email"): ws.cell(row, 9).hyperlink = "mailto:" + r["email"]
        if r.get("site"): ws.cell(row, 10).hyperlink = r["site"]
        if not r.get("email"):
            ws.cell(row, 11).hyperlink = "https://www.google.com/search?q=" + urllib.parse.quote(f"{r['nom'].split(' | ')[0]} {r.get('ville') or ''} contact email")
        for c in ws[row]:
            c.font = Font(name=F, size=10, color="1155CC" if c.hyperlink else "000000", underline="single" if c.hyperlink else None)
            c.border = Border(bottom=thin); c.alignment = Alignment(vertical="center")
        ws.cell(row, 14).number_format = "dd/mm/yyyy"
    last = ws.max_row
    ws.freeze_panes = "D2"; ws.auto_filter.ref = f"A1:O{last}"
    dv = DataValidation(type="list", formula1='"' + ",".join(STATUTS) + '"', allow_blank=True); ws.add_data_validation(dv); dv.add(f"M2:M{last}")
    yel = PatternFill("solid", fgColor="FFF6D6")
    for col in "LMNO":
        for rr in range(2, last + 1): ws[f"{col}{rr}"].fill = yel
    ws.conditional_formatting.add(f"A2:O{last}", FormulaRule(formula=['$M2="Client"'], fill=PatternFill("solid", fgColor="D8F0DE")))
    ws.conditional_formatting.add(f"A2:O{last}", FormulaRule(formula=['OR($M2="Pas intéressé",$M2="Ne plus appeler")'], font=Font(color="999999")))
    sn = f"'{ws.title}'"
    s = wb.create_sheet("Résumé")
    s["A1"] = f"Résumé des prospects – {titre}"; s["A1"].font = Font(name=F, bold=True, size=14)
    s.append([]); s.append(["Catégorie", "Entreprises", "Mobiles (WhatsApp)", "Avec e-mail"])
    for c in s[3]: c.font = Font(name=F, bold=True, color="FFFFFF"); c.fill = H
    for i, c in enumerate(cats, 4):
        s.cell(i, 1, c)
        s.cell(i, 2, f"=COUNTIF({sn}!$B$2:$B${last},A{i})")
        s.cell(i, 3, f'=COUNTIFS({sn}!$B$2:$B${last},A{i},{sn}!$G$2:$G${last},"Mobile*")')
        s.cell(i, 4, f'=COUNTIFS({sn}!$B$2:$B${last},A{i},{sn}!$I$2:$I${last},"?*")')
    t = 4 + len(cats); s.cell(t, 1, "Total")
    for col in "BCD": s[f"{col}{t}"] = f"=SUM({col}4:{col}{t - 1})"
    s.cell(t + 2, 1, "Suivi des appels")
    for j, v in enumerate(STATUTS, t + 3):
        s.cell(j, 1, v); s.cell(j, 2, f"=COUNTIF({sn}!$M$2:$M${last},A{j})")
    s.column_dimensions["A"].width = 46
    for col in "BCD": s.column_dimensions[col].width = 20
    for row in s.iter_rows(min_row=4):
        for c in row: c.font = Font(name=F, bold=(c.row in (t, t + 2)))
    g = wb.create_sheet("Mode d'emploi")
    lines = ["Mode d'emploi",
             "• Colonnes jaunes (Apporteur, Statut, Date d'appel, Notes) : à remplir après chaque appel. Exemple : Nadia · Intéressé · 02/12/2026 · « rappeler jeudi 15 h, vend sur Amazon US ».",
             "• Mobile (WhatsApp possible) : « Ouvrir WhatsApp » ou appel normal. Fixe : appeler en heures de bureau (9 h – 18 h) ; sinon e-mail, ou « Rechercher » pour le trouver.",
             "• « Ne plus appeler » : la personne a demandé à ne plus être contactée. Ne jamais la relancer.",
             "• Pas de messages WhatsApp en masse : WhatsApp bloque les numéros qui envoient trop de messages non sollicités.",
             "• Toujours demander au début si l'entreprise a déjà une société aux États-Unis.",
             "• Argument : encaisser des clients du monde entier (Stripe, PayPal, compte bancaire américain), vendre aux États-Unis, crédibilité auprès de clients étrangers. Jamais « 0 impôt » : les impôts dépendent du pays de résidence (au Maroc : règles de l'Office des Changes ; en Tunisie : réglementation des changes de la BCT — conseiller de voir un comptable).",
             "",
             "Sources : téléphones et adresses issus de Google Maps ; e-mails et sites relevés sur les sites officiels des entreprises. Coordonnées professionnelles uniquement.",
             "Données réservées à la prospection LLC Facile (RGPD / loi 09-08) : ne pas partager hors de l'équipe."]
    for i, l in enumerate(lines, 1):
        c = g.cell(i, 1, l); c.font = Font(name=F, size=14 if i == 1 else 11, bold=(i == 1)); c.alignment = Alignment(wrap_text=True, vertical="top")
    g.column_dimensions["A"].width = 120
    wb.save(out); print("ok", len(rows), "prospects ->", out)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else "France")
