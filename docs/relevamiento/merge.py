#!/usr/bin/env python3
"""Une el relevamiento en content/publicaciones.json.

Fuentes, en orden de prioridad:
  memoria.json   perfil institucional (Memoria Académica FaHCE-UNLP): metadatos canónicos
  youtube.json   los dos canales propios de YouTube
  papers.json, books.json, press.json, media.json, intl.json   relevamiento por agentes
  manual.json    correcciones y altas a mano (pisa todo lo anterior)

Los ítems sin verificar o descartados quedan en research/revisar.json.
"""
import json, os, re, sys, unicodedata, difflib, datetime
from urllib.parse import urlparse, parse_qs, parse_qsl, urlencode

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
if not os.path.exists(os.path.join(RAIZ, 'content')):
    RAIZ = os.path.dirname(RAIZ)  # cuando vive en docs/relevamiento/
TEMAS = ['china', 'estados-unidos', 'brics', 'eurasia', 'america-latina', 'argentina', 'brasil', 'europa',
         'medio-oriente', 'guerra-mundial-hibrida', 'transicion-hegemonica', 'economia-tecnologia', 'teoria']
TIPOS = ['nota', 'academico', 'libro', 'video', 'radio']
KINDS = {'Conversatorio': 'Conversación', 'Entrada de enciclopedia': 'Capítulo de libro', 'Charla': 'Conferencia',
         'Presentación de libro': 'Conferencia', 'Debate': 'Panel', 'Mesa redonda': 'Panel', 'Seminario': 'Conferencia'}
IDIOMAS_OK = {'es', 'pt', 'en', 'zh', 'fr', 'it', 'ru', 'de', 'ar', 'tr'}


TITULOS = {}


FAMILIA = {'Artículo': 'A', 'Dossier': 'A', 'Reseña': 'A', 'Entrevista': 'A',
           'Capítulo de libro': 'C', 'Libro': 'L', 'Boletín (coordinación)': 'L', 'Ponencia': 'P', 'Conferencia': 'P', 'Tesis': 'T'}


def cargar(nombre):
    p = os.path.join(AQUI, nombre)
    if not os.path.exists(p):
        return []
    try:
        d = json.load(open(p, encoding='utf-8'))
    except Exception as e:
        print(f'!! {nombre}: JSON inválido ({e})', file=sys.stderr)
        return []
    return d if isinstance(d, list) else d.get('items', [])


def sin_acentos(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn')


def clave(s):
    return re.sub(r'[^a-z0-9一-鿿]+', ' ', sin_acentos(str(s or '')).lower()).strip()


def slug(s, maximo=64):
    base = re.sub(r'[^a-z0-9]+', '-', sin_acentos(s).lower()).strip('-')
    if len(base) > maximo:
        base = base[:maximo].rsplit('-', 1)[0]
    return base or 'publicacion'


def yt_id(url):
    if not url:
        return ''
    u = urlparse(url)
    if 'youtu.be' in u.netloc:
        return u.path.strip('/').split('/')[0]
    if 'youtube' in u.netloc:
        if u.path.startswith('/watch'):
            return (parse_qs(u.query).get('v') or [''])[0]
        m = re.match(r'/(?:live|shorts|embed)/([\w-]{6,})', u.path)
        if m:
            return m.group(1)
    return ''


def url_norm(u):
    if not u:
        return ''
    p = urlparse(u.strip())
    host = p.netloc.lower().replace('www.', '')
    q = ''
    if 'youtube' in host and yt_id(u):
        return 'yt:' + yt_id(u)
    # La consulta se conserva (hay sitios que identifican la nota ahí: noticia.php?noti_id=…, ?p=…),
    # sin los parámetros de seguimiento.
    pares = [(k, v) for k, v in parse_qsl(p.query) if not k.lower().startswith('utm_') and k.lower() not in ('fbclid', 'gclid', 'si', 'ref', 'feature')]
    if pares:
        q = '?' + urlencode(sorted(pares))
    return host + p.path.rstrip('/') + q


REGLAS = [
    ('china', r'\bchin[ao]s?\b|franja y la ruta|ruta de la seda|belt and road|pek[ií]n|beijing|deepseek|中国'),
    ('estados-unidos', r'estados unidos|ee\.? ?uu|\btrump\b|\bbiden\b|estadounidense|united states|\bus\b(?!$)|\busa\b|washington|americanistas|globalistas|tlcan'),
    ('brics', r'\bbrics'),
    ('eurasia', r'eurasia|\brusia\b|\brussia|ucrania|ukraine|\botan\b|\bnato\b|afganist|putin|\bindia\b'),
    ('america-latina', r'am[eé]rica latina|latin america|latinoam|suram[eé]rica|sudam[eé]rica|nuestra am[eé]rica|mercosur|alianza del pac[ií]fico|celac|bolivia|ecuador|venezuela|\bchile\b|m[eé]xico|\bbid\b|cumbre de las am[eé]ricas|patria grande|regionalismo'),
    ('argentina', r'argentin|milei|kirchner|macri|cambiemos|duhalde|malvinas|gran la plata|\bcgt\b|jujuy|grupo productivo|kosteki|2001'),
    ('brasil', r'brasil|brazil|\blula\b|lulis|dilma|bolsonaro'),
    ('europa', r'\beurop|uni[oó]n europea|espa[nñ]a|brexit|alemania|francia|\bue\b'),
    ('medio-oriente', r'\bir[aá]n\b|israel|palestin|medio oriente|oriente medio|middle east|soleimani|ormuz|gaza|siria'),
    ('guerra-mundial-hibrida', r'guerra mundial|h[ií]brida|hybrid world war|fragmentada|guerra h[ií]brida'),
    ('transicion-hegemonica', r'transici[oó]n|transition|hegemon|multipolar|orden mundial|\(des\)orden|mapa del poder|sistema mundial|sistema-mundo|world system|unipolar|caos sist[eé]mico|nuevo momento geopol|world power'),
    ('economia-tecnologia', r'econom|tecno|industria|comerci|desarrollo|financ|litio|inflaci|capitalismo|d[oó]lar|aranceles|inteligencia artificial|\bia\b|semiconduc'),
]


def temas_auto(texto):
    t = sin_acentos(texto).lower()
    t2 = texto.lower()
    return [slug_ for slug_, rx in REGLAS if re.search(rx, t) or re.search(rx, t2)]


def limpiar_titulo(t):
    t = re.sub(r'[\U0001F000-\U0001FAFF\U00002600-\U000027BF\U0001F1E6-\U0001F1FF⬀-⯿️‍]', '', str(t or ''))
    t = re.sub(r'\s+', ' ', t).strip(' .|-–—')
    letras = [c for c in t if c.isalpha()]
    if letras and sum(c.isupper() for c in letras) / len(letras) > 0.7 and len(letras) > 12:
        t = t.capitalize()
    return t


def pulir(t):
    """Saca del título lo que en su propio sitio sobra: «Entrevista a Gabriel Merino», «Gabriel Merino:»…"""
    t = re.sub(r'^(?:Entrevista\s*[/.|]\s*)?(?:Dr\.\s*)?(?:Gabriel\s+)?Merino(?:,\s*[^:]{0,30})?:\s*', '', t)
    t = re.sub(r'^Gabriel Merino\s*[|/.]\s*', '', t)
    t = re.sub(r'^Entrevista(?: Exclusiva)?[.:]\s+', '', t)
    t = re.sub(r'\s*[|/–—-]\s*(?:[Ee]ntrevista a|[Aa]nálisis de|Dr\.)?\s*Gabriel M(?:erino)?\b.*$', '', t)
    t = re.sub(r'(?:,\s*por|:\s*análisis de|:\s*com|\s+bajo la lupa de)\s+Gabriel Merino\s*$', '', t)
    t = re.sub(r'"([^"]+)"', r'“\1”', t)
    t = re.sub(r'\s+', ' ', t).strip(' .|-–—')
    return t[:1].upper() + t[1:] if t else t


def fecha_ok(f):
    f = str(f or '').strip()
    return f if re.fullmatch(r'\d{4}(-\d{2}(-\d{2})?)?', f) else (re.match(r'\d{4}', f).group(0) if re.match(r'\d{4}', f) else '')


def normalizar(raw, origen):
    it = dict(raw)
    it['title'] = limpiar_titulo(it.get('title'))
    it['type'] = it.get('type') if it.get('type') in TIPOS else 'nota'
    it['date'] = fecha_ok(it.get('date'))
    it['lang'] = (it.get('lang') or 'es').lower()[:2]
    if it['lang'] not in IDIOMAS_OK:
        it['lang'] = 'es'
    it['source'] = re.sub(r'\s+', ' ', str(it.get('source') or '')).strip()
    it['summary'] = re.sub(r'\s+', ' ', str(it.get('summary') or '')).strip()
    it['topics'] = [t for t in (it.get('topics') or []) if t in TEMAS]
    aut = it.get('authors') or []
    if isinstance(aut, str):
        aut = [a.strip() for a in re.split(r';|,(?= [A-ZÁÉÍÓÚ])', aut) if a.strip()]
    aut = ['Gabriel Merino' if re.search(r'merino', a, re.I) else a for a in aut]
    it['authors'] = aut if len(aut) > 1 else []
    it['url'] = (it.get('url') or '').strip()
    if not it.get('youtubeId') and yt_id(it['url']):
        it['youtubeId'] = yt_id(it['url'])
    if origen not in ('memoria', 'youtube', 'tektonikos', 'papers', 'books'):
        crudo = it['title']
        it['title'] = TITULOS.get('url:' + url_norm(it['url'])) or TITULOS.get(clave(crudo)) or TITULOS.get(clave(pulir(crudo))) or pulir(crudo)
    it['_origen'] = origen
    it['_k'] = clave(it['title'])
    return it


def mismo(a, b):
    """¿Son la misma obra?"""
    if a.get('youtubeId') and a.get('youtubeId') == b.get('youtubeId'):
        return True
    ua, ub = url_norm(a.get('url')), url_norm(b.get('url'))
    if ua and ua == ub:
        return True
    if a.get('doi') and b.get('doi') and a['doi'].lower() == b['doi'].lower():
        return True
    grupo = lambda t: 'texto' if t in ('academico', 'libro') else t
    if grupo(a['type']) != grupo(b['type']):
        return False
    # Un artículo y un capítulo con el mismo título son dos publicaciones distintas.
    fa, fb = FAMILIA.get(a.get('kind')), FAMILIA.get(b.get('kind'))
    if grupo(a['type']) == 'texto' and fa and fb and fa != fb:
        return False
    if a['lang'] != b['lang']:
        return False
    ya, yb = a['date'][:4], b['date'][:4]
    if ya and yb and abs(int(ya) - int(yb)) > 1:
        return False
    ka, kb = a['_k'], b['_k']
    if not ka or not kb:
        return False
    if ka == kb:
        return True
    corto, largo = sorted([ka, kb], key=len)
    if len(corto) > 28 and largo.startswith(corto):
        return True
    return difflib.SequenceMatcher(None, ka, kb).ratio() > 0.93


def fusionar(base, otro):
    """base manda; otro completa lo que falte."""
    for campo in ('summary', 'doi', 'pdf', 'body', 'duration', 'youtubeId', 'image'):
        if not base.get(campo) and otro.get(campo):
            base[campo] = otro[campo]
    if len(otro.get('date', '')) > len(base.get('date', '')) and otro['date'][:4] == base['date'][:4]:
        base['date'] = otro['date']
    if not base.get('authors') and otro.get('authors'):
        base['authors'] = otro['authors']
    base['topics'] = list(dict.fromkeys((base.get('topics') or []) + (otro.get('topics') or [])))
    u = otro.get('url') or ''
    if u and url_norm(u) != url_norm(base.get('url')):
        # Para lo académico: el enlace principal es la revista o el DOI; el repositorio queda como secundario.
        if base.get('repo') and url_norm(base.get('url')) == url_norm(base['repo']) and 'memoria.fahce' not in u and 'academia.edu' not in u:
            base['url'] = u
        elif not base.get('url'):
            base['url'] = u
    if base.get('doi') and base.get('repo') and url_norm(base.get('url')) == url_norm(base['repo']):
        base['url'] = 'https://doi.org/' + base['doi']
    return base


def main():
    previo = os.path.join(RAIZ, 'content', 'publicaciones.json')
    if os.path.exists(previo) and '--forzar' not in sys.argv:
        if any(i.get('added') for i in json.load(open(previo, encoding='utf-8')).get('items', [])):
            sys.exit('publicaciones.json ya tiene cambios hechos desde el panel o la tarea de YouTube. '
                     'Este script lo regenera desde cero y los pisaría. Si de verdad querés hacerlo: --forzar')
    fuentes = [('memoria', 'memoria.json'), ('youtube', 'youtube.json'), ('tektonikos', 'tektonikos.json'), ('papers', 'papers.json'), ('books', 'books.json'),
               ('intl', 'intl.json'), ('media', 'media.json'), ('media', 'media_sin_fecha.json'), ('media', 'extra_videos.json'),
               ('press', 'press.json'),
               # Segunda ronda (diciembre de 2026): TV, radio, prensa y medios de afuera que no entraron en la primera.
               ('media2', 'ronda2_media.json'), ('press2', 'ronda2_press.json'), ('intl2', 'ronda2_intl.json')]
    # Datos de YouTube leídos de la página de cada video: fecha de publicación, duración y canal.
    meta_yt = {}
    ruta_meta = os.path.join(AQUI, 'yt_meta.txt')
    if os.path.exists(ruta_meta):
        for linea in open(ruta_meta, encoding='utf-8'):
            partes = linea.strip().split('|')
            if len(partes) == 5:
                meta_yt[partes[0]] = dict(date=partes[1], duration=int(partes[2]), canal=partes[3], estado=partes[4])
    ruta_t = os.path.join(AQUI, 'titulos.json')
    if os.path.exists(ruta_t):
        TITULOS.update({('url:' + url_norm(k)) if k.startswith('http') else clave(k): v for k, v in json.load(open(ruta_t, encoding='utf-8')).items()})
    excluir = {clave(x) for x in cargar('excluir.json')}
    aprobados = {clave(x) for x in cargar('aprobar.json')}
    lista, revisar = [], []
    for origen, archivo in fuentes:
        crudos = cargar(archivo)
        n_nuevos = 0
        for raw in crudos:
            it = normalizar(raw, origen)
            if not it['title'] or it['_k'] in excluir or clave(limpiar_titulo(raw.get('title'))) in excluir:
                continue
            my = meta_yt.get(it.get('youtubeId') or '')
            if my:
                if my['estado'] == 'dup':
                    continue  # ya está en su propio canal
                if len(it['date']) < 10:
                    it['date'] = my['date']
                it['duration'] = my['duration']
                it['verified'] = True
                if not it['source'] or it['source'].lower().startswith('canal de youtube'):
                    it['source'] = my['canal']
            it['kind'] = KINDS.get(it.get('kind'), it.get('kind'))
            # Dos ítems de la misma fuente nunca son la misma obra (p. ej. boletines I, II, III).
            previo = next((p for p in lista if p['_origen'] != origen and mismo(p, it)), None)
            if previo:
                fusionar(previo, it)
                continue
            crudo_k = clave(limpiar_titulo(raw.get('title')))
            if origen not in ('memoria', 'youtube') and it['_k'] not in aprobados and crudo_k not in aprobados and (not it.get('verified') or not it.get('url')):
                revisar.append({k: v for k, v in it.items() if not k.startswith('_')} | {'origen': origen})
                continue
            lista.append(it)
            n_nuevos += 1
        print(f'{archivo:14s} {len(crudos):4d} leídos  {n_nuevos:4d} nuevos')

    # Correcciones a mano
    for m in cargar('manual.json'):
        it = normalizar(m, 'manual')
        previo = next((p for p in lista if mismo(p, it)), None)
        if previo:
            previo.update({k: v for k, v in m.items() if v not in (None, '')})
            previo['_k'] = clave(previo['title'])
        else:
            lista.append(it)

    # Una nota que solo reseña una entrevista ya cargada como audio o video (mismo título, misma semana) sobra.
    av = [x for x in lista if x['type'] in ('radio', 'video')]
    def sobra(n):
        if n['type'] != 'nota' or n.get('kind') != 'Entrevista':
            return False
        for x in av:
            if x['_k'] == n['_k'] and x['date'][:7] == n['date'][:7]:
                if not x.get('summary') and n.get('summary'):
                    x['summary'] = n['summary']
                x['topics'] = list(dict.fromkeys((x.get('topics') or []) + (n.get('topics') or [])))
                return True
        return False
    lista = [x for x in lista if not sobra(x)]

    usados, salida = set(), []
    for it in lista:
        it['topics'] = [t for t in TEMAS if t in set(it['topics']) | set(temas_auto(' '.join([it['title'], it.get('summary', '')])))]
        ident = it.get('id') or slug(it['title'])
        base_id, n = ident, 2
        while ident in usados:
            ident = f'{base_id}-{n}'
            n += 1
        usados.add(ident)
        orden = ['id', 'type', 'kind', 'title', 'lang', 'date', 'source', 'authors', 'url', 'pdf', 'doi', 'repo', 'youtubeId',
                 'duration', 'short', 'channel', 'summary', 'body', 'topics', 'image', 'i18n']
        it['id'] = ident
        limpio = {}
        for k in orden:
            v = it.get(k)
            if v in (None, '', [], False, {}):
                continue
            limpio[k] = v
        limpio['status'] = 'publicado'
        salida.append(limpio)

    # Correcciones puntuales por id (research/correcciones.json), surgidas de la verificación contra las fuentes.
    ruta_c = os.path.join(AQUI, 'correcciones.json')
    correcciones = json.load(open(ruta_c, encoding='utf-8')) if os.path.exists(ruta_c) else {}
    for it in list(salida):
        t = it['title'].replace('«', '“').replace('»', '”')
        if t.endswith('EE.UU'):
            t += '.'
        if it.get('source', '').startswith('Xinhua'):
            # Las etiquetas de género de la agencia no son parte del título.
            t = re.sub(r'^(\(Franja y Ruta\) )?(Especial|Resumen|Comentario|Entrevista|Enfoque|Xinhua Commentary|Interview|Feature): ', '', t)
            t = t[:1].upper() + t[1:]
        it['title'] = t
        c = correcciones.get(it['id'])
        if not c:
            continue
        if c.get('_borrar'):
            salida.remove(it)
            usados.discard(it['id'])
            continue
        for k, v in c.items():
            if isinstance(v, dict) and 'reemplazar' in v:
                it[k] = it.get(k, '').replace(v['reemplazar'][0], v['reemplazar'][1])
            elif k == 'id':
                assert v not in usados, v
                usados.discard(it['id'])
                usados.add(v)
                it['id'] = v
            else:
                it[k] = v
    faltan = set(correcciones) - {i['id'] for i in salida} - {k for k, v in correcciones.items() if v.get('_borrar') or v.get('id')}
    if faltan:
        print('correcciones sin destino:', sorted(faltan))

    def orden_fecha(it):
        return (it.get('date', '') + '-00-00')[:10]

    salida.sort(key=lambda it: (orden_fecha(it), it['title']), reverse=True)
    previo_path = os.path.join(RAIZ, 'content', 'publicaciones.json')
    destacada = ''
    if os.path.exists(previo_path):
        try:
            destacada = json.load(open(previo_path, encoding='utf-8')).get('destacada', '')
        except Exception:
            pass
    if destacada not in usados:
        destacada = ''
    json.dump({'version': 1, 'destacada': destacada, 'items': salida}, open(previo_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump(revisar, open(os.path.join(AQUI, 'revisar.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

    from collections import Counter
    print('TOTAL', len(salida), dict(Counter(i['type'] for i in salida)))
    print('idiomas', dict(Counter(i['lang'] for i in salida)))
    print('a revisar', len(revisar), dict(Counter(i['origen'] for i in revisar)))
    print('sin temas', sum(1 for i in salida if not i.get('topics')), '· sin resumen', sum(1 for i in salida if not i.get('summary')))


if __name__ == '__main__':
    main()
