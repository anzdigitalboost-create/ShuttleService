import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
import siteConfig from '../config/siteConfig';
import { SUPPORTED_LANGUAGES, getPathWithoutLang } from '../config/languages';

export const SEO = ({ 
  title, 
  description, 
  keywords,
  canonical,
  ogImage,
  ogType = 'website',
  currentLang = 'en'
}) => {
  const location = useLocation();
  const siteName = siteConfig.siteName;
  const defaultDescription = siteConfig.description;
  const defaultKeywords = siteConfig.keywords;
  const siteUrl = siteConfig.siteUrl;
  const defaultImage = `${siteUrl}/images/fleet-van.jpg`;

  const fullTitle = title ? `${title} | ${siteName}` : siteName;
  const metaDescription = description || defaultDescription;
  const metaKeywords = keywords || defaultKeywords;
  
  // Get the clean path without language prefix for canonical and hreflang
  const cleanPath = canonical || getPathWithoutLang(location.pathname);
  const canonicalUrl = `${siteUrl}${cleanPath === '/' ? '' : cleanPath}`;
  const imageUrl = ogImage || defaultImage;

  // Get language name for meta tag
  const currentLanguage = SUPPORTED_LANGUAGES.find(l => l.code === currentLang);
  const languageName = currentLanguage ? currentLanguage.name : 'English';

  return (
    <Helmet>
      {/* Primary Meta Tags */}
      <html lang={currentLang} />
      <title>{fullTitle}</title>
      <meta name="title" content={fullTitle} />
      <meta name="description" content={metaDescription} />
      <meta name="keywords" content={metaKeywords} />
      
      {/* Canonical URL */}
      <link rel="canonical" href={canonicalUrl} />

      {/* No hreflang alternates: the pages that use this component (booking,
          Hobbiton day tours) exist in English only. A /ja/… or /zh/… copy of
          them is the same English page and is canonical to the URL above. */}

      {/* Open Graph / Facebook */}
      <meta property="og:type" content={ogType} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={metaDescription} />
      <meta property="og:image" content={imageUrl} />
      <meta property="og:site_name" content={siteName} />
      <meta property="og:locale" content={currentLang === 'en' ? 'en_NZ' : `${currentLang}_${currentLang.toUpperCase()}`} />
      
      {/* Alternate locales for Open Graph */}
      {SUPPORTED_LANGUAGES.filter(l => l.code !== currentLang).map(lang => (
        <meta key={lang.code} property="og:locale:alternate" content={lang.code === 'en' ? 'en_NZ' : `${lang.code}_${lang.code.toUpperCase()}`} />
      ))}

      {/* Twitter */}
      <meta property="twitter:card" content="summary_large_image" />
      <meta property="twitter:url" content={canonicalUrl} />
      <meta property="twitter:title" content={fullTitle} />
      <meta property="twitter:description" content={metaDescription} />
      <meta property="twitter:image" content={imageUrl} />

      {/* Additional SEO Tags */}
      <meta name="robots" content="index, follow" />
      <meta name="language" content={languageName} />
      <meta name="revisit-after" content="7 days" />
      <meta name="author" content={siteConfig.siteName} />
      
      {/* Geo Tags for Local SEO */}
      <meta name="geo.region" content="NZ" />
      <meta name="geo.placename" content="Auckland" />
      <meta name="geo.position" content="-36.8485;174.7633" />
      <meta name="ICBM" content="-36.8485, 174.7633" />

      {/* Content Language */}
      <meta httpEquiv="content-language" content={currentLang} />
    </Helmet>
  );
};

export default SEO;
