import React, { useEffect } from 'react';

interface SEOProps {
  title: string;
  description: string;
  canonicalPath?: string;
  type?: 'website' | 'product';
}

export const SEO: React.FC<SEOProps> = ({
  title,
  description,
  canonicalPath,
  type = 'website',
}) => {
  useEffect(() => {
    const cleanTitle = title.trim();
    const cleanDescription = description.trim().slice(0, 300);
    document.title = cleanTitle;

    const setMeta = (selector: string, attribute: 'name' | 'property', key: string, value: string) => {
      let element = document.head.querySelector(selector) as HTMLMetaElement | null;
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attribute, key);
        document.head.appendChild(element);
      }
      element.content = value;
    };

    setMeta('meta[name="description"]', 'name', 'description', cleanDescription);
    setMeta('meta[property="og:title"]', 'property', 'og:title', cleanTitle);
    setMeta('meta[property="og:description"]', 'property', 'og:description', cleanDescription);
    setMeta('meta[property="og:type"]', 'property', 'og:type', type === 'product' ? 'product' : 'website');
    setMeta('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');

    let canonical = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = new URL(canonicalPath || window.location.pathname, window.location.origin).toString();
  }, [title, description, canonicalPath, type]);

  return null;
};
