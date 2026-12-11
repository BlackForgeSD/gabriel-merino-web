// Asignación automática de temas a partir del título (se usa al traer videos de YouTube).
const REGLAS = [
  ['china', /\bchin[ao]s?\b|franja y la ruta|ruta de la seda|pek[ií]n|beijing|deepseek|taiw[aá]n|xi jinping/],
  ['estados-unidos', /estados unidos|ee\.? ?uu|\btrump\b|\bbiden\b|estadounidense|washington|casa blanca/],
  ['brics', /\bbrics/],
  ['eurasia', /eurasia|\brusia\b|ucrania|\botan\b|afganist|putin|\bindia\b/],
  ['america-latina', /am[eé]rica latina|latinoam|suram[eé]rica|sudam[eé]rica|nuestra am[eé]rica|mercosur|celac|bolivia|ecuador|venezuela|\bchile\b|m[eé]xico|colombia|patria grande/],
  ['argentina', /argentin|milei|kirchner|macri|malvinas/],
  ['brasil', /brasil|\blula\b|bolsonaro/],
  ['europa', /\beurop|uni[oó]n europea|espa[nñ]a|alemania|francia|reino unido/],
  ['medio-oriente', /\bir[aá]n\b|israel|palestin|medio oriente|oriente medio|gaza|siria|ormuz/],
  ['guerra-mundial-hibrida', /guerra mundial|h[ií]brida|fragmentada/],
  ['transicion-hegemonica', /transici[oó]n|hegemon|multipolar|orden mundial|\(des\)orden|mapa del poder|sistema mundial|geopol[ií]tic/],
  ['economia-tecnologia', /econom|tecnol|industria|comerci|desarrollo|financ|litio|inflaci|d[oó]lar|arancel|inteligencia artificial/],
];

export function temasDe(texto) {
  const t = String(texto || '').toLowerCase();
  return REGLAS.filter(([, rx]) => rx.test(t)).map(([tema]) => tema);
}
