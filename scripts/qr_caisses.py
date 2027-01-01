"""Pose l'autocollant QR code sur toutes les caisses : site, vidéo d'accueil, catalogue et dépliant.

Pour changer l'adresse du QR code : VITE_PUBLIC_URL dans .env.local (la même que le site),
ou ADRESSE_PROVISOIRE ci-dessous tant que le site n'est pas en ligne. Puis relancer :

    pip install pillow numpy opencv-python-headless pymupdf segno imageio-ffmpeg
    python scripts/qr_caisses.py

Repart toujours des images sans étiquette de originaux/sans-etiquette. Recompiler le site ensuite.
"""
import io, os, pathlib, re, subprocess, tempfile, zipfile
import cv2, imageio_ffmpeg, numpy as np, pymupdf, segno
from PIL import Image

ADRESSE_PROVISOIRE = 'https://isiam.ma/'

R = pathlib.Path(__file__).resolve().parent.parent
SRC, IMG = R / 'originaux/sans-etiquette', R / 'public/images/marsa'
PPTX, PDF, PLI = R / 'originaux/catalogue-canva.pptx', R / 'public/docs/catalogue-marsa-smart.pdf', R / 'public/docs/flyer-marsa-smart.pdf'
VIDEO = 'MARSA-SMART-Hero-Waves'
NUIT, JOUR = (236, 226, 220), (232, 230, 228)  # teinte du papier, BGR
COUV, P4 = [(715, 1292), (841, 1267), (838, 1393), (711, 1422)], [(1057, 585), (1146, 568), (1144, 660), (1057, 677)]
CAISSE = [(890, 592), (1015, 564), (1013, 692), (887, 722)]
place = lambda coins, k, x, y: [(a * k + x, b * k + y) for a, b in coins]
# image sans étiquette : autocollants (coins haut gauche, haut droit, bas droit, bas gauche ; teinte)
POSES = {
    'catalogue-couverture': [(COUV, NUIT)],
    'catalogue-page-4': [(P4, JOUR)],
    'depliant-exterieur': [(place(COUV, .5532, 1414.1, 195.4), NUIT), (place(P4, .5526, 714, 156.6), JOUR)],
    'accueil': [([(1384, 501), (1448, 487), (1447, 552), (1382, 567)], NUIT)],
    'caisse-plaques': [(CAISSE, JOUR)],
    'caisse-glace': [(CAISSE, JOUR)],
    'capteur': [([(1000, 752), (1190, 729), (1190, 916), (1000, 941)], (222, 212, 206))],
    'vue-eclatee': [([(592, 1248), (674, 1231), (673, 1315), (590, 1334)], JOUR)],
}
MEDIAS = {'ppt/media/image1.png': 'catalogue-couverture', 'ppt/media/image4.png': 'catalogue-page-4'}


def adresse():
    for f in ('.env.local', '.env'):
        if (R / f).exists():
            m = re.search(r'^VITE_PUBLIC_URL=[ \t]*["\']?([^\s"\'#]+)', (R / f).read_text('utf8'), re.M)
            if m:
                return m[1].rstrip('/') + '/'
    return ADRESSE_PROVISOIRE


def autocollant(photo, url, coins, papier):
    """Carré blanc arrondi portant le QR code, en perspective, avec ombre portée."""
    h, w = photo.shape[:2]
    k, n = 4, 1200  # suréchantillonnage, côté de l'autocollant à plat
    qr = np.array([list(l) for l in segno.make(url, error='l', micro=False).matrix], np.uint8)
    marge = 2.6
    pas = n / (len(qr) + 2 * marge)
    plat = np.full((n, n, 3), papier, np.float32)
    for y, x in zip(*np.nonzero(qr)):
        a, b = round((x + marge) * pas), round((y + marge) * pas)
        plat[b:round((y + 1 + marge) * pas), a:round((x + 1 + marge) * pas)] = (26, 20, 18)
    plat *= np.linspace(1.03, .9, n, dtype=np.float32)[:, None, None]  # la lumière vient du haut
    r, forme = 80, np.zeros((n, n), np.uint8)
    cv2.rectangle(forme, (r, 0), (n - r, n), 255, -1); cv2.rectangle(forme, (0, r), (n, n - r), 255, -1)
    for c in ((r, r), (n - r, r), (r, n - r), (n - r, n - r)):
        cv2.circle(forme, c, r, 255, -1)
    e = (coins[1][0] - coins[0][0]) / 126  # taille de l'autocollant, pour l'ombre
    b = int(30 * max(1, e))
    x0, y0 = max(0, int(min(p[0] for p in coins)) - b), max(0, int(min(p[1] for p in coins)) - b)
    x1, y1 = min(w, int(max(p[0] for p in coins)) + b), min(h, int(max(p[1] for p in coins)) + b)
    dst = np.float32([((x - x0) * k, (y - y0) * k) for x, y in coins])
    M = cv2.getPerspectiveTransform(np.float32([(0, 0), (n, 0), (n, n), (0, n)]), dst)
    t, petit = ((x1 - x0) * k, (y1 - y0) * k), (x1 - x0, y1 - y0)
    enc = cv2.resize(cv2.warpPerspective(plat, M, t, flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE), petit, interpolation=cv2.INTER_AREA)
    a = cv2.resize(cv2.warpPerspective(forme, M, t), petit, interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    ombre = cv2.GaussianBlur(np.roll(a, (round(3 * e), round(-2 * e)), (0, 1)), (0, 0), 3.2 * e) * .6
    zone = photo[y0:y1, x0:x1].astype(np.float32) * (1 - ombre[..., None])
    grain = np.random.default_rng(1).normal(0, 1.6, zone.shape[:2])[..., None]
    out = photo.copy()
    out[y0:y1, x0:x1] = np.clip(zone * (1 - a[..., None]) + (enc + grain) * a[..., None], 0, 255)
    return out


def webp(image, chemin, q):
    Image.fromarray(image[..., [2, 1, 0, 3][:image.shape[2]]]).save(chemin, quality=q, method=6)


def pdf(chemin, photos):
    """Remplace la photo de fond des pages {numéro: image} ; le reste du document ne bouge pas."""
    doc = pymupdf.open(stream=chemin.read_bytes())
    for p, image in photos.items():
        jpg, taille = io.BytesIO(), image.shape[1::-1]
        Image.fromarray(image[..., ::-1]).save(jpg, 'JPEG', quality=92, subsampling=0)
        xref = next(m[0] for m in doc[p].get_images(full=True) if m[2:4] == taille and doc[p].get_image_rects(m[0]))
        doc.update_stream(xref, jpg.getvalue(), compress=0)
        doc.xref_set_key(xref, 'Filter', '/DCTDecode')
    chemin.write_bytes(doc.tobytes(garbage=1))
    return pymupdf.open(chemin)


def vue(page, zoom):
    v = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), alpha=False)
    return Image.frombytes('RGB', (v.width, v.height), v.samples)


def video(avant, apres):
    """Incruste la zone retouchée dans la vidéo d'accueil : la caisse y est immobile."""
    change = cv2.dilate((cv2.absdiff(avant, apres).max(2) > 3).astype(np.uint8) * 255, np.ones((5, 5), np.uint8))
    with tempfile.TemporaryDirectory() as t:
        calque = os.path.join(t, 'calque.png')
        cv2.imwrite(calque, np.dstack([apres, cv2.GaussianBlur(change, (0, 0), .8)]))
        subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-v', 'error', '-y', '-i', str(R / 'originaux/videos/accueil-original.mp4'), '-i', calque,
                        '-filter_complex', '[0][1]overlay=format=auto,format=yuv420p', '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '20',
                        '-movflags', '+faststart', str(R / f'public/videos/marsa/{VIDEO}.mp4')], check=True)


def main():
    url, im = adresse(), {}
    for nom, poses in POSES.items():
        brut = cv2.imread(str(SRC / f'{nom}.webp'), cv2.IMREAD_UNCHANGED)
        photo = brut[..., :3]
        for coins, papier in poses:
            photo = autocollant(photo, url, coins, papier)
        im[nom] = np.dstack([photo, brut[..., 3]]) if brut.shape[2] == 4 else photo

    for nom in ('caisse-plaques', 'caisse-glace', 'capteur', 'vue-eclatee'):
        webp(im[nom], IMG / f'{nom}.webp', 90)
        if nom != 'vue-eclatee':
            i = im[nom]
            Image.fromarray(i[..., [2, 1, 0, 3][:i.shape[2]]]).resize((800, 533), Image.LANCZOS).save(IMG / f'{nom}-800.webp', quality=84, method=6)

    ok, avant = cv2.VideoCapture(str(R / 'originaux/videos/accueil-original.mp4')).read()
    video(avant, im['accueil'])
    webp(im['accueil'], IMG / f'motion/{VIDEO}-poster.webp', 88)

    tmp = PPTX.with_suffix('.tmp')
    with zipfile.ZipFile(PPTX) as a, zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED) as b:
        for e in a.infolist():
            n = MEDIAS.get(e.filename)
            b.writestr(e, cv2.imencode('.png', im[n], [cv2.IMWRITE_PNG_COMPRESSION, 9])[1].tobytes() if n else a.read(e.filename))
    os.replace(tmp, PPTX)

    doc = pdf(PDF, {0: im['catalogue-couverture'], 3: im['catalogue-page-4']})
    for p in (1, 4):
        vue(doc[p - 1], 3).resize((1000, 1419), Image.LANCZOS).save(R / f'public/catalogue/page-{p}.webp', quality=88, method=6)
    page = vue(pdf(PLI, {0: im['depliant-exterieur']})[0], 190 / 72)
    for nom, x0, x1 in (('dos', 741, 1481), ('couverture', 1481, 2222)):
        page.crop((x0, 0, x1, 1571)).save(R / f'public/catalogue/{nom}.webp', quality=88, method=6)
    (R / 'originaux/depliant.pdf').write_bytes(PLI.read_bytes())
    print('QR code :', url, '(provisoire)' if url == ADRESSE_PROVISOIRE else '')


if __name__ == '__main__':
    main()
