#!/usr/bin/env python3
"""Vuelca las traducciones de traducciones.json en content/publicaciones.json.

traducciones.json guarda, por idioma, el texto original (título o resumen) y su
traducción: { "pt": { "title": { original: traducido }, "summary": { … } }, … }.
Como la clave es el texto y no el id, sirve aunque cambien los ids. Lo que ya
esté traducido a mano en una publicación (campo i18n) no se pisa.

Con --faltan escribe para_traducir.json con lo que todavía no tiene traducción.
"""
import json, os, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
if not os.path.exists(os.path.join(RAIZ, 'content')):
    RAIZ = os.path.dirname(RAIZ)
RUTA = os.path.join(RAIZ, 'content', 'publicaciones.json')
IDIOMAS = ('pt', 'en', 'zh')

datos = json.load(open(RUTA, encoding='utf-8'))
trad = json.load(open(os.path.join(AQUI, 'traducciones.json'), encoding='utf-8'))
puestas, faltan = 0, []

for it in datos['items']:
    falta = {}
    for lang in IDIOMAS:
        destino = it.setdefault('i18n', {}).setdefault(lang, {})
        for campo in ('title', 'summary'):
            original = (it.get(campo) or '').strip()
            if not original or destino.get(campo) or (campo == 'title' and it.get('lang') == lang):
                continue
            valor = trad.get(lang, {}).get(campo, {}).get(original)
            if valor:
                destino[campo] = valor
                puestas += 1
            else:
                falta.setdefault(campo, []).append(lang)
        if not destino:
            del it['i18n'][lang]
    if not it['i18n']:
        del it['i18n']
    for k in ('status', 'added'):  # quedan al final, como los escribe el panel
        if k in it:
            it[k] = it.pop(k)
    if falta:
        faltan.append({'id': it['id'], 'lang': it.get('lang'),
                       **({'title': it['title'], 'title_a': falta['title']} if 'title' in falta else {}),
                       **({'summary': it['summary'], 'summary_a': falta['summary']} if 'summary' in falta else {})})

json.dump(datos, open(RUTA, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
open(RUTA, 'a', encoding='utf-8').write('\n')
print(f'{puestas} traducciones puestas · {len(faltan)} publicaciones con algo sin traducir')
if '--faltan' in sys.argv:
    json.dump(faltan, open(os.path.join(AQUI, 'para_traducir.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
