"""Prueba de integración. Usar únicamente con base y bucket descartables locales."""
import asyncio, json, os, re, subprocess, tempfile
from pathlib import Path
from playwright.async_api import async_playwright

BASE = 'http://127.0.0.1:4321/'
CLAVE = os.environ['TEST_PASSWORD']
if not os.environ['DATABASE_URL'].split('@')[-1].startswith('127.0.0.1:') or not os.environ['R2_ENDPOINT'].startswith('http://127.0.0.1:'):
    raise SystemExit('La prueba requiere PostgreSQL y almacenamiento locales.')


ok = 0


def comprobar(cond, texto):
    global ok
    if not cond:
        raise AssertionError('FALLÓ: ' + texto)
    ok += 1
    print('  ✓', texto)


async def main():
    n0 = len(json.loads(Path('content/publicaciones.json').read_text())['items'])
    async with async_playwright() as p:
        nav = await p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        ctx = await nav.new_context(viewport={'width': 1280, 'height': 900}, locale='es-AR')
        pg = await ctx.new_page()
        errores = []
        pg.on('pageerror', lambda e: errores.append(str(e)))
        async def datos():
            resp = await ctx.request.get(BASE+'api/panel')
            assert resp.ok
            return await resp.json()
        async def archivo():
            return (await datos())['pub']
        publico = await p.request.new_context()
        comprobar((await publico.get(BASE+'api/panel')).status == 401, 'el panel requiere sesión')
        comprobar((await publico.post(BASE+'api/auth/sign-up/email')).status == 404, 'sin registro público')
        pg.on('response', lambda r: print('HTTP',r.status,r.url) if r.status>=400 else None)
        pg.set_default_timeout(15000)

        print('Ingreso')
        await pg.goto(BASE + 'admin/')
        await pg.fill('#email', os.environ['ADMIN_EMAIL'])
        await pg.fill('#clave', 'clave-erronea')
        await pg.click('button[type=submit]')
        await pg.wait_for_selector('.p-error:not([hidden])')
        comprobar('Revisá' in await pg.inner_text('.p-error'), 'una clave mala muestra el error y no entra')
        await pg.fill('#email', os.environ['ADMIN_EMAIL'])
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
        d = (await archivo())
        nuevo = d['items'][0]
        comprobar(len(d['items']) == n0 + 1 and nuevo['id'] == 'nota-de-prueba-que-pasa-con-los-brics', 'la agrega primera en la lista, con id legible')
        comprobar(nuevo['date'] == '2026-02-09' and nuevo['type'] == 'nota' and nuevo['kind'] == 'Columna' and nuevo['status'] == 'publicado', 'guarda fecha, tipo, clase y estado')
        comprobar(nuevo['topics'] == ['brics'] and '中文' in nuevo['summary'] and nuevo['lang'] == 'es', 'guarda temas, idioma y texto con acentos y chino sin romperlo')
        await pg.wait_for_selector('.p-aviso--ok', timeout=20000)
        comprobar((await publico.get(BASE+'p/'+nuevo['id']+'/')).ok, 'queda visible sin recompilar')

        print('Editar')
        fila = pg.locator('.p-item', has_text='Nota de prueba').first
        await fila.get_by_role('button', name='Editar').click()
        comprobar(await pg.input_value('#f-titulo') == 'Nota de prueba: ¿qué pasa con los BRICS?' and await pg.input_value('#f-dia') == '09', 'el formulario abre con los datos cargados')
        await pg.fill('#f-titulo', 'Nota de prueba editada')
        await pg.click('summary:has-text("Traducciones")')
        await pg.fill('#f-tr-t-en', 'Edited test note')
        await pg.click('.p-botones button[data-estado=publicado]')
        await pg.wait_for_selector('.p-lista')
        d = (await archivo())
        ed = next(i for i in d['items'] if i['id'] == nuevo['id'])
        comprobar(len(d['items']) == n0 + 1 and ed['title'] == 'Nota de prueba editada' and ed['i18n']['en']['title'] == 'Edited test note', 'edita sin duplicar, conserva el id y guarda la traducción')
        comprobar(ed['summary'] == nuevo['summary'] and ed.get('added') == nuevo.get('added'), 'no pierde los campos que no se tocaron')

        print('Portada')
        fila = pg.locator('.p-item', has_text='Nota de prueba editada').first
        await fila.get_by_role('button', name='Poner en portada').click()
        await pg.wait_for_selector('.p-boton--activo')
        comprobar((await archivo())['destacada'] == nuevo['id'], 'la pone en portada')

        print('Cambio simultáneo')
        actual = await datos()
        respuesta = await ctx.request.post(BASE+'api/panel', headers={'Origin':BASE[:-1]}, data={
            'revision':actual['revision']-1, 'cambio':{'accion':'borrar','id':nuevo['id']}})
        comprobar(respuesta.status == 409, 'una edición desactualizada no pisa la versión vigente')
        subprocess.run(['node','scripts/migrar.ts'], check=True)
        comprobar((await archivo())['destacada']==nuevo['id'], 'repetir migración respeta la portada editada')
        await pg.click('text=+ Nueva publicación')
        await pg.click('.pastillas button:has-text("Video")')
        await pg.fill('#f-titulo', 'Video de prueba')
        await pg.fill('#f-anio', '2026')
        await pg.fill('#f-link', 'https://youtu.be/Zz9prueba_1?si=abc')
        otro = await ctx.request.post(BASE+'api/panel', headers={'Origin':BASE[:-1]}, data={
            'revision':actual['revision'], 'cambio':{'accion':'portada','id':''}})
        comprobar(otro.ok, 'una actualización externa cambia la revisión')
        await pg.click('.p-botones button[data-estado=borrador]')
        await pg.wait_for_selector('.p-lista')
        d = (await archivo())
        v = next(i for i in d['items'] if i['title'] == 'Video de prueba')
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
        d = (await archivo())
        pp = next(i for i in d['items'] if i['title'] == 'Paper de prueba')
        comprobar(await (await publico.get(BASE+pp['pdf'])).body() == open(tmp,'rb').read(), 'se puede descargar el PDF subido')
        comprobar(pp['authors'] == ['Gabriel Merino', 'Ana Pérez'] and pp['kind'] == 'Artículo', 'guarda coautores y clase')

        print('Editar sin romper lo que el formulario no muestra')

        async def editar_sin_cambios(it):
            await pg.fill('.p-filtros input[type=search]', it['title'][:60])
            fila = pg.locator('.p-item', has_text=it['title'][:60]).first
            await fila.get_by_role('button', name='Editar').click()
            await pg.wait_for_selector('#f-titulo')
            await pg.click('.p-botones button[data-estado=publicado]')
            await pg.wait_for_selector('.p-lista')
            return next(i for i in (await archivo())['items'] if i['id'] == it['id'])

        todos = (await archivo())['items']
        libro = next(i for i in todos if i['type'] == 'libro' and i.get('pdf') and not i.get('image'))
        comprobar(await editar_sin_cambios(libro) == libro, 'abrir y guardar un libro con PDF lo deja idéntico (no pasa el PDF a tapa)')
        corto = next(i for i in todos if i.get('short'))
        comprobar(await editar_sin_cambios(corto) == corto, 'un Short sigue siendo Short después de editarlo')
        otro = next(i for i in todos if i['lang'] != 'es' and (i.get('i18n') or {}).get(i['lang'], {}).get('summary'))
        comprobar(await editar_sin_cambios(otro) == otro, 'una publicación en otro idioma conserva todas sus traducciones')
        await pg.fill('.p-filtros input[type=search]', '')

        print('Formulario')
        guardados = (await datos())['revision']
        await pg.click('text=+ Nueva publicación')
        await pg.fill('#f-titulo', 'Título a medio escribir')
        await pg.press('#f-titulo', 'Enter')
        await pg.wait_for_timeout(400)
        comprobar((await datos())['revision'] == guardados and await pg.locator('#f-titulo').count() == 1, 'Enter en una casilla no publica')
        await pg.click('.p-pestanas button:has-text("Publicaciones")')
        await pg.click('.p-pestanas button:has-text("Nueva publicación")')
        comprobar(await pg.input_value('#f-titulo') == 'Título a medio escribir', 'cambiar de pestaña y volver no pierde lo escrito')
        await pg.fill('#f-dia', '5.'); await pg.select_option('#f-mes', '05'); await pg.fill('#f-anio', '2024')
        await pg.click('.p-botones button[data-estado=publicado]')
        comprobar('número' in await pg.inner_text('.p-form .p-error') and (await datos())['revision'] == guardados, 'rechaza un día mal escrito («5.»)')
        await pg.fill('#f-dia', '')
        await pg.click('.pastillas button:has-text("Libro")')
        await pg.fill('#f-autores', 'Leandro Morgenfeld')
        await pg.click('.p-botones button[data-estado=borrador]')
        await pg.wait_for_selector('.p-lista')
        lb = next(i for i in (await archivo())['items'] if i['title'] == 'Título a medio escribir')
        comprobar(lb['authors'] == ['Gabriel Merino', 'Leandro Morgenfeld'] and 'source' not in lb, 'un solo coautor se guarda junto a Gabriel; un libro sin editorial se acepta')

        print('Borrar')
        fila = pg.locator('.p-item', has_text='Video de prueba').first
        await fila.get_by_role('button', name='Borrar').click()
        await fila.get_by_role('button', name='Sí, borrar').click()
        await pg.wait_for_function("!document.body.innerText.includes('Video de prueba')")
        comprobar('Zz9prueba_1' in (await archivo()).get('youtubeOcultos', []), 'un video borrado queda anotado para que la tarea diaria no lo vuelva a traer')
        fila = pg.locator('.p-item', has_text='Nota de prueba editada').first
        await fila.get_by_role('button', name='Borrar').click()
        await fila.get_by_role('button', name='Cancelar').click()
        comprobar(any(i['id'] == nuevo['id'] for i in (await archivo())['items']), 'cancelar no borra')
        await fila.get_by_role('button', name='Borrar').click()
        await fila.get_by_role('button', name='Sí, borrar').click()
        await pg.wait_for_function("!document.body.innerText.includes('Nota de prueba editada')")
        d = (await archivo())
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
        s = (await datos())['sitio']
        comprobar(s['email'] == 'prensa@ejemplo.com' and s['redes']['instagram'] == 'https://instagram.com/ejemplo' and s['redes']['x'] and len(s['estancias']) == 5, 'guarda email y redes sin tocar el resto')

        print('Privacidad de fotos')
        await pg.get_by_role('tab', name='Nueva publicación').click()
        await pg.fill('#f-titulo','Fotos privadas de prueba')
        await pg.set_input_files('#f-fotos',['public/og.png','public/og.png'])
        await pg.click('.p-botones button[data-estado=borrador]')
        await pg.wait_for_selector('.p-lista')
        nota = (await archivo())['items'][0]
        foto = BASE+nota['photos'][0]
        ficha = BASE+'p/'+nota['id']+'/'
        comprobar(len(nota['photos']) == 2 and foto.endswith('.webp'), 'varias fotos optimizadas')
        comprobar((await publico.get(foto)).status == 404 and (await publico.get(ficha)).status == 404, 'borrador y fotos privados')
        comprobar((await ctx.request.get(foto)).ok, 'el editor ve la foto')
        for path in ['sitemap.xml','rss.xml','archivo/','en/archivo/','pt/archivo/','zh/archivo/']:
            r = await publico.get(BASE+path)
            comprobar(r.ok and nota['id'] not in await r.text(), path+' excluye borradores')
        await pg.fill('#p-buscar',nota['title'])
        await pg.locator('.p-item').first.get_by_role('button',name='Editar').click()
        await pg.click('.p-botones button[data-estado=publicado]')
        await pg.wait_for_selector('.p-lista')
        comprobar((await publico.get(foto)).ok and nota['photos'][0] in await (await publico.get(ficha)).text(), 'fotos visibles al publicar')
        await pg.locator('.p-item').first.get_by_role('button',name='Borrar').click()
        await pg.get_by_role('button',name='Sí, borrar').click()
        await pg.wait_for_function("document.querySelector('.p-aviso--ok')?.innerText.includes('Borrado')")
        comprobar((await publico.get(foto)).status == 404, 'al borrar se retira la foto')

        print('Sesión')
        await pg.reload()
        await pg.wait_for_selector('.p-lista')
        comprobar(True, 'al recargar sigue adentro (sesión activa)')
        await pg.click('nav a:has-text("Salir")')
        await pg.wait_for_selector('#clave')
        comprobar((await ctx.request.get(BASE+'api/panel')).status == 401, 'la sesión se revoca al salir')

        print('Celular')
        await pg.set_viewport_size({'width': 390, 'height': 800})
        await pg.fill('#email', os.environ['ADMIN_EMAIL'])
        await pg.fill('#clave', CLAVE)
        await pg.click('button[type=submit]')
        await pg.wait_for_selector('.p-lista')
        await pg.click('text=+ Nueva publicación')
        ancho = await pg.evaluate('document.documentElement.scrollWidth')
        comprobar(ancho <= 392, f'el formulario entra en un celular sin scroll horizontal ({ancho}px)')
        comprobar(not errores, f'sin errores de JavaScript {errores}')
        await nav.close()
    print(f'\n{ok} comprobaciones OK')


asyncio.run(main())
