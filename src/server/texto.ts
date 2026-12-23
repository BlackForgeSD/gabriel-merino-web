import sanitizeHtml from 'sanitize-html';

// Mismo subconjunto que el editor. Nunca confiar en el navegador, la base ni el traductor.
export function limpiarCuerpo(html: string) {
  return sanitizeHtml(html, {
    allowedTags: ['p', 'br', 'h2', 'h3', 'strong', 'em', 'u', 's', 'blockquote', 'ul', 'ol', 'li', 'a'],
    allowedAttributes: { a: ['href'], ol: ['start'] },
    nonTextTags: ['script', 'style', 'textarea', 'option', 'xmp', 'iframe', 'svg', 'math'],
    allowedSchemes: ['http', 'https'],
    allowProtocolRelative: false,
    nestingLimit: 32,
    transformTags: {
      b: 'strong',
      i: 'em',
      a: (tagName, { href }): sanitizeHtml.Tag =>
        href && /^https?:\/\//i.test(href) && URL.canParse(href)
          ? { tagName, attribs: { href } }
          : { tagName: 'span', attribs: {} },
    },
  }).trim();
}
