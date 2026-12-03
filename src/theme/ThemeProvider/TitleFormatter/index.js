import React from 'react';
import {TitleFormatterProvider} from '@docusaurus/theme-common/internal';

// Show "LINC Gallery | Team" instead of Docusaurus's default "Team | LINC Gallery".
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
