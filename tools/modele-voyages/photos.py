"""Vraies photos du site modèle « agence de voyage » (Unsplash : usage commercial libre, sans mention obligatoire).
python3 tools/modele-voyages/photos.py -> modele-voyage/img/<nom>-{1400,640}.webp + partage.jpg. Une photo = un lieu précis : ne pas remettre d'images toutes du même style (demandé par Sandra)."""
import io, os, urllib.request
from PIL import Image
D = os.path.abspath(os.path.dirname(__file__) + "/../../modele-voyage/img")
P = {"amalfi": "1561956021-947f09ae0101", "amalfi-2": "1631970283998-871d73a06140", "amalfi-3": "1686252183235-67dfafa22f60",
 "lisbonne": "1585208798174-6cedd86e019a", "lisbonne-2": "1725824957994-8efb253b64df", "lisbonne-3": "1731273500789-7c9defe5a483",
 "tunis": "1607869861980-da5f9b8b4969", "tunis-2": "1728361328876-74e396d3defc", "tunis-3": "1680600827579-70e275365c88",
 "barcelone": "1593368858664-a7fe556ab936", "barcelone-2": "1583422409516-2895a77efded", "barcelone-3": "1701350934007-3f5b91e51a0f",
 "leman": "1567240047635-bd7ef9e5030b", "leman-2": "1684511137618-e70944f1fd9c", "leman-3": "1668719773092-304843ea6208",
 "quebec": "1576771304215-6d4d30f7bb63", "quebec-2": "1575540576545-3db8561c29e4", "quebec-3": "1687763340395-7d074b55e698",
 "bruxelles": "1575845664732-ee40fdc525a3", "bruxelles-2": "1662034602250-0387abdacdf9", "bruxelles-3": "1548092304-e0205cb0031b",
 "omra": "1602769490455-36cf9734dbcb", "omra-2": "1591004272853-1462c050dca8", "omra-3": "1711261817080-8f064416206c", "avion": "1558335693-befdd81a8823"}
def prend(i, w, h): return Image.open(io.BytesIO(urllib.request.urlopen(f"https://images.unsplash.com/photo-{i}?w={w}&h={h}&fit=crop&q=88&fm=jpg", timeout=60).read())).convert("RGB")
if __name__ == "__main__":
    for n, i in P.items():
        m = prend(i, 1400, 930); m.save(f"{D}/{n}-1400.webp", quality=78, method=6); m.resize((640, 425), Image.LANCZOS).save(f"{D}/{n}-640.webp", quality=76, method=6)
    prend(P["amalfi"], 1200, 630).save(f"{D}/partage.jpg", quality=84); print(len(P), "photos")
