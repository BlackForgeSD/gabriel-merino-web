#!/usr/bin/env python3
"""Prueba de punta a punta del panel contra una API de GitHub simulada.

Uso:  npm run build && npx astro preview --port 4321 &
      pip install playwright && playwright install chromium
      python3 tests/probar_panel.py [http://localhost:4321/]

No toca el repositorio real: intercepta todos los pedidos a api.github.com.
"""
import asyncio, base64, hashlib, json, os, re, sys, tempfile, datetime
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:4321/'
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CLAVE = 'clave-de-prueba-123'


class RepoFalso:
    def __init__(self):
        self.archivos = {}
        for ruta in ('content/publicaciones.json', 'content/sitio.json'):
            self.poner(ruta, open(os.path.join(RAIZ, ruta), 'rb').read())
        self.puts = []
        self.conflictos = 0

    def poner(self, ruta, datos):
        self.archivos[ruta] = {'datos': datos, 'sha': hashlib.sha1(datos + os.urandom(4)).hexdigest()}

    def json(self, ruta):
        return json.loads(self.archivos[ruta]['datos'].decode('utf-8'))

    async def atender(self, route):
        req = route.request
        m = re.match(r'https://api\.github\.com/repos/([^/]+/[^/?]+)(/[^?]*)?', req.url)
        camino = (m.group(2) or '') if m else ''
        if req.headers.get('authorization') != f'Bearer {CLAVE}':
            return await route.fulfill(status=401, json={'message': 'Bad credentials'})
        if camino == '':
            return await route.fulfill(json={'full_name': m.group(1), 'permissions': {'push': True}})
        if camino.startswith('/actions/'):
            ahora = datetime.datetime.now(datetime.timezone.utc).isoformat()
            return await route.fulfill(json={'workflow_runs': [{'id': 1, 'status': 'completed', 'conclusion': 'success', 'created_at': ahora, 'head_sha': 'x'}]})
        if camino.startswith('/contents/'):
            ruta = camino[len('/contents/'):]
            if req.method == 'GET':
                a = self.archivos.get(ruta)
                if not a:
                    return await route.fulfill(status=404, json={'message': 'Not Found'})
                return await route.fulfill(json={'content': base64.encodebytes(a['datos']).decode(), 'sha': a['sha'], 'encoding': 'base64'})
            if req.method == 'PUT':
                cuerpo = json.loads(req.post_data)
                a = self.archivos.get(ruta)
                if a and cuerpo.get('sha') != a['sha']:
                    self.conflictos += 1
                    return await route.fulfill(status=409, json={'message': f'{ruta} does not match'})
                self.poner(ruta, base64.b64decode(cuerpo['content']))
                self.puts.append((ruta, cuerpo['message']))
                return await route.fulfill(status=200 if a else 201, json={'content': {'sha': self.archivos[ruta]['sha']}})
        return await route.fulfill(status=404, json={'message': 'Not Found'})


ok = 0


def comprobar(cond, texto):
    global ok
    if not cond:
        raise AssertionError('FALLÓ: ' + texto)
    ok += 1
    print('  ✓', texto)


async def main():
    repo = RepoFalso()
    n0 = len(repo.json('content/publicaciones.json')['items'])
    async with async_playwright() as p:
        nav = await p.chromium.launch()
        ctx = await nav.new_context(viewport={'width': 1280, 'height': 900}, locale='es-AR')
        pg = await ctx.new_page()
        errores = []
        pg.on('pageerror', lambda e: errores.append(str(e)))
        await ctx.route('https://api.github.com/**', repo.atender)
        pg.set_default_timeout(15000)

        print('Ingreso')
        await pg.goto(BASE + 'admin/')
        await pg.fill('#clave', 'clave-mala')
        await pg.click('button[type=submit]')
        await pg.wait_for_selector('.p-error:not([hidden])')
        comprobar('no es válida' in await pg.inner_text('.p-error'), 'una clave mala muestra el error y no entra')
        await pg.fill('#clave', CLAVE)
        await pg.click('button[type=submit]')
        await pg.wait_for_selector('.p-lista')
        comprobar(f'de {n0}' in await pg.inner_text('.p-conteo'), f'con la clave buena lista las {n0} publicaciones')

        print('Nueva publicación')
        await pg.click('text=+ Nueva publicación')
        await pg.click('.p-botones button[data-estado=publicado]')
        comprobar('Falta el título' in await pg.inner_text('.p-form .p-error'), 'sin título no deja publicar')
        await pg.fill('#f-titulo', 'Nota de prueba: ¿qué pasa con los BRICS?')
        await pg.fill('#f-dia', '31'); await pg.select_option('#f-mes', '02'); await pg.fill('#f-anio', '2026')
        await pg.click('.p-botones button[data-estado=publicado]')
        comprobar('no existe' in await pg.inner_text('.p-form .p-error'), 'rechaza el 31 de febrero')
        await pg.fill('#f-dia', '9')
        await pg.fill('#f-fuente', 'Tektónikos')
        await pg.fill('#f-link', 'tektonikos.website/nota')
        await pg.click('.p-botones button[data-estado=publicado]')
        comprobar('https://' in await pg.inner_text('.p-form .p-error'), 'rechaza un link sin https://')
        await pg.fill('#f-link', 'https://tektonikos.website/nota-de-prueba/')
        await pg.check('.p-temas label:has-text("BRICS") input')
        await pg.fill('#f-resumen', 'Resumen de prueba con ñ y acentos: áéíóú 中文.')
        await pg.click('.p-botones button[data-estado=publicado]')
        await pg.wait_for_selector('.p-lista')
        d = repo.json('content/publicaciones.json')
        nuevo = d['items'][0]
        comprobar(len(d['items']) == n0 + 1 and nuevo['id'] == 'nota-de-prueba-que-pasa-con-los-brics', 'la agrega primera en la lista, con id legible')
        comprobar(nuevo['date'] == '2026-02-09' and nuevo['type'] == 'nota' and nuevo['kind'] == 'Columna' and nuevo['status'] == 'publicado', 'guarda fecha, tipo, clase y estado')
        comprobar(nuevo['topics'] == ['brics'] and '中文' in nuevo['summary'] and nuevo['lang'] == 'es', 'guarda temas, idioma y texto con acentos y chino sin romperlo')
        await pg.wait_for_selector('.p-aviso--ok', timeout=20000)
        # Con GitHub Pages el panel sigue la publicación; con otro hosting solo avisa que tarda uno o dos minutos.
        sigue = await pg.get_attribute('#panel', 'data-publicacion') == 'github'
        esperado = 'Ya está en el sitio' if sigue else 'uno o dos minutos'
        comprobar(esperado in await pg.inner_text('.p-aviso'), 'avisa cuando la publicación automática terminó' if sigue else 'avisa que el sitio se actualiza solo')

        print('Editar')
        fila = pg.locator('.p-item', has_text='Nota de prueba').first
        await fila.get_by_role('button', name='Editar').click()
        comprobar(await pg.input_value('#f-titulo') == 'Nota de prueba: ¿qué pasa con los BRICS?' and await pg.input_value('#f-dia') == '09', 'el formulario abre con los datos cargados')
        await pg.fill('#f-titulo', 'Nota de prueba editada')
        await pg.click('summary:has-text("Traducciones")')
        await pg.fill('#f-tr-t-en', 'Edited test note')
        await pg.click('.p-botones button[data-estado=publicado]')
        await pg.wait_for_selector('.p-lista')
        d = repo.json('content/publicaciones.json')
        ed = next(i for i in d['items'] if i['id'] == nuevo['id'])
        comprobar(len(d['items']) == n0 + 1 and ed['title'] == 'Nota de prueba editada' and ed['i18n']['en']['title'] == 'Edited test note', 'edita sin duplicar, conserva el id y guarda la traducción')
        comprobar(ed['summary'] == nuevo['summary'] and ed.get('added') == nuevo.get('added'), 'no pierde los campos que no se tocaron')

        print('Portada')
        fila = pg.locator('.p-item', has_text='Nota de prueba editada').first
        await fila.get_by_role('button', name='Poner en portada').click()
        await pg.wait_for_selector('.p-boton--activo')
        comprobar(repo.json('content/publicaciones.json')['destacada'] == nuevo['id'], 'la pone en portada')

        print('Cambio simultáneo')
        ext = repo.json('content/publicaciones.json')
        ext['items'].append({'id': 'cambio-externo', 'type': 'nota', 'title': 'Cambio hecho por otra vía', 'lang': 'es', 'status': 'publicado'})
        repo.poner('content/publicaciones.json', json.dumps(ext, ensure_ascii=False).encode())
        await pg.click('text=+ Nueva publicación')
        await pg.click('.pastillas button:has-text("Video")')
        await pg.fill('#f-titulo', 'Video de prueba')
        await pg.fill('#f-anio', '2026')
        await pg.fill('#f-link', 'https://youtu.be/Zz9prueba_1?si=abc')
        await pg.click('.p-botones button[data-estado=borrador]')
        await pg.wait_for_selector('.p-lista')
        d = repo.json('content/publicaciones.json')
        v = next(i for i in d['items'] if i['title'] == 'Video de prueba')
        comprobar(repo.conflictos == 1 and any(i['id'] == 'cambio-externo' for i in d['items']), 'si el contenido cambió por otro lado, relee y guarda sin pisar ese cambio')
        comprobar(v['status'] == 'borrador' and v['youtubeId'] == 'Zz9prueba_1' and v['date'] == '2026', 'guarda el borrador y reconoce el link de YouTube')
        comprobar(await pg.locator('.p-estado--borrador').count() == 1, 'el borrador se ve marcado en la lista')

        print('Subir archivo')
        tmp = os.path.join(tempfile.mkdtemp(), 'Artículo de prueba (final).pdf')
        open(tmp, 'wb').write(b'%PDF-1.4 prueba ' + os.urandom(2048))
        await pg.click('text=+ Nueva publicación')
        await pg.click('.pastillas button:has-text("Texto académico")')
        await pg.fill('#f-titulo', 'Paper de prueba')
        await pg.fill('#f-anio', '2025')
        await pg.fill('#f-autores', 'Gabriel Merino, Ana Pérez')
        await pg.set_input_files('#f-archivo', tmp)
        await pg.click('.p-botones button[data-estado=publicado]')
        await pg.wait_for_selector('.p-lista')
        d = repo.json('content/publicaciones.json')
        pp = next(i for i in d['items'] if i['title'] == 'Paper de prueba')
        ruta_pdf = 'public/' + pp['pdf']
        comprobar(re.fullmatch(r'uploads/[a-z0-9]+-articulo-de-prueba-final\.pdf', pp['pdf']) and repo.archivos[ruta_pdf]['datos'] == open(tmp, 'rb').read(), 'sube el PDF tal cual y lo enlaza')
        comprobar(pp['authors'] == ['Gabriel Merino', 'Ana Pérez'] and pp['kind'] == 'Artículo', 'guarda coautores y clase')

        print('Editar sin romper lo que el formulario no muestra')

        async def editar_sin_cambios(it):
            await pg.fill('.p-filtros input[type=search]', it['title'][:60])
            fila = pg.locator('.p-item', has_text=it['title'][:60]).first
            await fila.get_by_role('button', name='Editar').click()
            await pg.wait_for_selector('#f-titulo')
            await pg.click('.p-botones button[data-estado=publicado]')
            await pg.wait_for_selector('.p-lista')
            return next(i for i in repo.json('content/publicaciones.json')['items'] if i['id'] == it['id'])

        todos = repo.json('content/publicaciones.json')['items']
        libro = next(i for i in todos if i['type'] == 'libro' and i.get('pdf') and not i.get('image'))
        comprobar(await editar_sin_cambios(libro) == libro, 'abrir y guardar un libro con PDF lo deja idéntico (no pasa el PDF a tapa)')
        corto = next(i for i in todos if i.get('short'))
        comprobar(await editar_sin_cambios(corto) == corto, 'un Short sigue siendo Short después de editarlo')
        otro = next(i for i in todos if i['lang'] != 'es' and (i.get('i18n') or {}).get(i['lang'], {}).get('summary'))
        comprobar(await editar_sin_cambios(otro) == otro, 'una publicación en otro idioma conserva todas sus traducciones')
        await pg.fill('.p-filtros input[type=search]', '')

        print('Formulario')
        guardados = len(repo.puts)
        await pg.click('text=+ Nueva publicación')
        await pg.fill('#f-titulo', 'Título a medio escribir')
        await pg.press('#f-titulo', 'Enter')
        await pg.wait_for_timeout(400)
        comprobar(len(repo.puts) == guardados and await pg.locator('#f-titulo').count() == 1, 'Enter en una casilla no publica')
        await pg.click('.p-pestanas button:has-text("Publicaciones")')
        await pg.click('.p-pestanas button:has-text("Nueva publicación")')
        comprobar(await pg.input_value('#f-titulo') == 'Título a medio escribir', 'cambiar de pestaña y volver no pierde lo escrito')
        await pg.fill('#f-dia', '5.'); await pg.select_option('#f-mes', '05'); await pg.fill('#f-anio', '2024')
        await pg.click('.p-botones button[data-estado=publicado]')
        comprobar('número' in await pg.inner_text('.p-form .p-error') and len(repo.puts) == guardados, 'rechaza un día mal escrito («5.»)')
        await pg.fill('#f-dia', '')
        await pg.click('.pastillas button:has-text("Libro")')
        await pg.fill('#f-autores', 'Leandro Morgenfeld')
        await pg.click('.p-botones button[data-estado=borrador]')
        await pg.wait_for_selector('.p-lista')
        lb = next(i for i in repo.json('content/publicaciones.json')['items'] if i['title'] == 'Título a medio escribir')
        comprobar(lb['authors'] == ['Gabriel Merino', 'Leandro Morgenfeld'] and 'source' not in lb, 'un solo coautor se guarda junto a Gabriel; un libro sin editorial se acepta')

        print('Borrar')
        fila = pg.locator('.p-item', has_text='Video de prueba').first
        await fila.get_by_role('button', name='Borrar').click()
        await fila.get_by_role('button', name='Sí, borrar').click()
        await pg.wait_for_function("!document.body.innerText.includes('Video de prueba')")
        comprobar('Zz9prueba_1' in repo.json('content/publicaciones.json').get('youtubeOcultos', []), 'un video borrado queda anotado para que la tarea diaria no lo vuelva a traer')
        fila = pg.locator('.p-item', has_text='Nota de prueba editada').first
        await fila.get_by_role('button', name='Borrar').click()
        await fila.get_by_role('button', name='Cancelar').click()
        comprobar(any(i['id'] == nuevo['id'] for i in repo.json('content/publicaciones.json')['items']), 'cancelar no borra')
        await fila.get_by_role('button', name='Borrar').click()
        await fila.get_by_role('button', name='Sí, borrar').click()
        await pg.wait_for_function("!document.body.innerText.includes('Nota de prueba editada')")
        d = repo.json('content/publicaciones.json')
        comprobar(all(i['id'] != nuevo['id'] for i in d['items']) and d['destacada'] == '', 'borra y saca la portada que apuntaba ahí')

        print('Datos del sitio')
        await pg.click('.p-pestanas button:has-text("Datos del sitio")')
        await pg.fill('#s-email', 'no-es-un-mail')
        await pg.click('.p-botones button[type=submit]')
        comprobar('no parece válido' in await pg.inner_text('.p-form .p-error'), 'rechaza un email mal escrito')
        await pg.fill('#s-email', 'prensa@ejemplo.com')
        await pg.fill('#s-red-instagram', 'https://instagram.com/ejemplo')
        await pg.click('.p-botones button[type=submit]')
        await pg.wait_for_function("document.querySelector('.p-aviso') && !document.querySelector('.p-aviso').hidden && document.querySelector('.p-aviso').innerText.includes('Guardado')")
        s = repo.json('content/sitio.json')
        comprobar(s['email'] == 'prensa@ejemplo.com' and s['redes']['instagram'] == 'https://instagram.com/ejemplo' and s['redes']['x'] and len(s['estancias']) == 5, 'guarda email y redes sin tocar el resto')

        print('Sesión')
        await pg.reload()
        await pg.wait_for_selector('.p-lista')
        comprobar(True, 'al recargar sigue adentro (clave recordada en el dispositivo)')
        await pg.click('nav a:has-text("Salir")')
        await pg.wait_for_selector('#clave')
        comprobar(await pg.evaluate("localStorage.getItem('gm-panel-clave')") is None, 'al salir borra la clave del dispositivo')

        print('Celular')
        await pg.set_viewport_size({'width': 390, 'height': 800})
        await pg.fill('#clave', CLAVE)
        await pg.click('button[type=submit]')
        await pg.wait_for_selector('.p-lista')
        await pg.click('text=+ Nueva publicación')
        ancho = await pg.evaluate('document.documentElement.scrollWidth')
        comprobar(ancho <= 392, f'el formulario entra en un celular sin scroll horizontal ({ancho}px)')
        if len(sys.argv) > 2:
            await pg.screenshot(path=sys.argv[2] + '-movil.png', full_page=True)
            await pg.set_viewport_size({'width': 1280, 'height': 900})
            await pg.screenshot(path=sys.argv[2] + '-form.png', full_page=True)
            await pg.click('.p-pestanas button:has-text("Publicaciones")')
            await pg.screenshot(path=sys.argv[2] + '-lista.png')

        comprobar(not errores, f'sin errores de JavaScript {errores}')
        await nav.close()
    print(f'\n{ok} comprobaciones OK')


asyncio.run(main())
