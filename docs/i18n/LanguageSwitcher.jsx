import React from 'react';

const LANGS = [
  {locale: 'en', label: 'English', group: 'english'},
  {locale: 'pt-BR', label: 'Português (Brasil)', group: 'pt-br'},
  {locale: 'es', label: 'Español', group: 'es'},
];

/** Links the same docs page in every language. `page` is the file name without extension. */
export function LanguageSwitcher({locale, page}) {
  return (
    <nav aria-label="Language" style={{display: 'flex', gap: 16, flexWrap: 'wrap', margin: '0 0 24px', fontSize: 14}}>
      {LANGS.map((l) =>
        l.locale === locale ? (
          <strong key={l.locale} lang={l.locale} aria-current="page">{l.label}</strong>
        ) : (
          <a key={l.locale} lang={l.locale} hrefLang={l.locale} target="_top" href={`./?path=/docs/docs-${l.group}-${page}--docs`}>
            {l.label}
          </a>
        ),
      )}
    </nav>
  );
}
