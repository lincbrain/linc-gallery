import React from 'react';
import {TitleFormatterProvider} from '@docusaurus/theme-common/internal';

// Overrides Docusaurus's @theme/ThemeProvider/TitleFormatter so browser tab
// titles read "<site> | <page>" (e.g. "LINC Gallery | Team") rather than the
// default "<page> | <site>". Pages with no title of their own, or titled with
// the site name (like the home page), show just "LINC Gallery".
const formatter = ({title, siteTitle, titleDelimiter}) => {
  const pageTitle = title?.trim();
  if (!pageTitle || pageTitle === siteTitle) {
    return siteTitle;
  }
  return `${siteTitle} ${titleDelimiter} ${pageTitle}`;
};

export default function ThemeProviderTitleFormatter({children}) {
  return (
    <TitleFormatterProvider formatter={formatter}>
      {children}
    </TitleFormatterProvider>
  );
}
