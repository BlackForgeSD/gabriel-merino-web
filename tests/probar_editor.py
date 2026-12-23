"""Integración del editor. Usar únicamente con el servidor y base descartable locales."""
import asyncio
import os
from playwright.async_api import async_playwright

BASE = 'http://127.0.0.1:4321/'
ORIGEN = {'Origin': BASE[:-1]}


async def main():
    if not os.environ['DATABASE_URL'].split('@')[-1].startswith('127.0.0.1:'):
        raise SystemExit('La prueba requiere PostgreSQL local.')
    async with async_playwright() as p:
        nav = await p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        ctx = await nav.new_context(viewport={'width': 390, 'height': 820})
        pg = await ctx.new_page()
        pg.set_default_timeout(8000)
        errores = []
        pg.on('pageerror', lambda e: errores.append(str(e)))
        api = ctx.request
        assert (await api.post(BASE+'api/traducir', headers=ORIGEN, data={})).status == 401
        assert (await api.get(BASE+'api/panel?id=ejemplo')).status == 401
        await pg.goto(BASE+'admin/')
        await pg.fill('#email', os.environ['ADMIN_EMAIL'])
        await pg.fill('#clave', os.environ['TEST_PASSWORD'])
        await pg.click('button[type=submit]')
        await pg.wait_for_selector('.p-lista')
        assert (await api.post(BASE+'api/traducir', headers={'Origin': 'https://otro.test'}, data={})).status == 403
        inicial = await (await api.get(BASE+'api/panel?lista=1')).json()
        assert all('i18n' not in it and 'bodyHtml' not in it for it in inicial['pub']['items'])
        print('✓ Permisos, origen y listado liviano')

        # Simulación del proveedor en el servidor de prueba. Nunca usar una clave real.
        assert inicial['traductor'] and os.environ.get('AZURE_TRANSLATOR_KEY') == 'simulada-local'
        await pg.click('text=+ Nueva publicación')
        await pg.fill('#f-titulo', 'Mercado de prueba')
        await pg.fill('#f-resumen', 'Mercado y economía')
        await pg.locator('#f-cuerpo').click()
        await pg.keyboard.type('Mercado mundial')
        await pg.keyboard.press('Control+a')
        barra = pg.locator('.p-editor').first
        await barra.get_by_role('button', name='Negrita').click()
        await barra.get_by_role('button', name='Enlace', exact=True).click()
        await pg.fill('.p-url:visible input', 'https://example.org/nota')
        await pg.click('.p-url:visible button:has-text("Aplicar")')
        await pg.wait_for_selector('#f-cuerpo strong')
        await pg.wait_for_selector('#f-cuerpo a')
        await pg.click('summary:has-text("Traducciones")')
        await pg.fill('#f-tr-t-en', 'Revisado manualmente')
        await pg.uncheck('.p-opciones input[value=pt]')
        generar = pg.get_by_role('button', name='Generar traducciones')
        await generar.click()
        await pg.wait_for_selector('.p-generador :text("Traducciones listas")')
        assert await pg.input_value('#f-tr-t-en') == 'Revisado manualmente'
        assert await pg.input_value('#f-tr-t-pt') == ''
        assert '市场' in await pg.input_value('#f-tr-t-zh')
        assert 'Market' in await pg.inner_text('#f-tr-c-en')
        assert await pg.evaluate('document.documentElement.scrollWidth') <= 390
        assert (await (await api.get(BASE+'api/panel?lista=1')).json())['revision'] == inicial['revision']
        print('✓ Traducciones editables, sin publicar, sin pisar cambios y sin desbordar en celular')

        await pg.fill('#f-titulo', 'Sin cupo')
        await pg.check('.p-opciones input[value=pt]')
        await generar.click()
        await pg.wait_for_selector('.p-generador :text("Se agotó el cupo")')
        assert await pg.input_value('#f-tr-t-en') == 'Revisado manualmente'
        assert 'Market' in await pg.inner_text('#f-tr-c-en')
        await pg.fill('#f-titulo', 'Mercado de prueba')
        await pg.fill('#f-tr-r-en', 'Reviewed')
        await pg.click('button[data-estado=borrador]')
        await pg.wait_for_selector('.p-lista')
        item = (await (await api.get(BASE+'api/panel')).json())['pub']['items'][0]
        assert not item.get('url') and item['i18n']['en']['summary'] == 'Reviewed'
        assert '<strong>' in item['bodyHtml'] and '市场' in item['i18n']['zh']['bodyHtml']
        ruta = 'p/'+item['id']+'/'
        assert (await api.get(BASE+'en/'+ruta)).status == 404
        print('✓ Sin cupo conserva las ediciones y permite guardar un borrador privado')

        await pg.reload()
        await pg.fill('#p-buscar', 'Mercado de prueba')
        await pg.locator('.p-item').first.get_by_role('button', name='Editar').click()
        await pg.wait_for_selector('#f-cuerpo a')
        await pg.click('button[data-estado=publicado]')
        await pg.wait_for_selector('.p-lista')
        for prefijo, texto, lang in [('', 'Mercado', 'es'), ('en/', 'Market', 'en'), ('zh/', '市场', 'zh'), ('pt/', 'Mercado', 'es')]:
            await pg.goto(BASE+prefijo+ruta)
            cuerpo = pg.locator('.pub .texto-nota')
            assert await cuerpo.get_attribute('lang') == lang
            assert texto in await cuerpo.locator('strong').inner_text()
            assert await cuerpo.locator('a').get_attribute('href') == 'https://example.org/nota'
        print('✓ Recarga, publicación sin medio, formato, enlaces y alternativa original en los cuatro idiomas')

        anterior = {
            'id': 'prueba-texto-anterior', 'type': 'nota', 'lang': 'es', 'status': 'publicado',
            'title': 'Ejemplo anterior', 'body': '<em>literal</em>\n\nOtro párrafo',
            'i18n': {'en': {'bodyHtml': '<p onclick="x">Safe<script>x</script></p>'}},
        }
        revision = (await (await api.get(BASE+'api/panel?lista=1')).json())['revision']
        resp = await api.post(BASE+'api/panel', headers=ORIGEN, data={
            'revision': revision, 'cambio': {'accion': 'guardar', 'datos': anterior, 'nuevo': True},
        })
        assert resp.ok
        datos = await (await api.get(BASE+'api/panel?id='+anterior['id'])).json()
        assert datos['i18n']['en']['bodyHtml'] == '<p>Safe</p>'
        await pg.goto(BASE+'p/'+anterior['id']+'/')
        assert await pg.locator('.pub__cuerpo p').all_text_contents() == ['<em>literal</em>', 'Otro párrafo']
        await pg.goto(BASE+'admin/')
        await pg.fill('#p-buscar', anterior['title'])
        await pg.locator('.p-item').first.get_by_role('button', name='Editar').click()
        await pg.wait_for_selector('#f-cuerpo p')
        assert await pg.locator('#f-cuerpo p').all_text_contents() == ['<em>literal</em>', 'Otro párrafo']
        assert not errores, errores
        print('✓ Texto plano histórico y filtrado de HTML recibido por la API')
        await nav.close()


asyncio.run(main())
