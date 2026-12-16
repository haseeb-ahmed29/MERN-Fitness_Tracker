import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const SITE_URL = 'https://corex-puce.vercel.app';
const SHARE_IMAGE = `${SITE_URL}/og-image.png`;

const publicPages = {
  '/': {
    title: 'CoreX Fitness Tracker | Workouts, Meals & Progress',
    description:
      'Build lasting fitness habits with CoreX. Track workouts, meals, nutrition, and progress in one simple fitness tracker.',
    type: 'website',
  },
  '/demo': {
    title: 'Explore the CoreX Fitness Tracker Demo',
    description:
      'Explore the CoreX fitness tracker demo: preview workout planning, meal and nutrition tracking, progress insights, and habit-building tools.',
    type: 'website',
  },
};

function setMeta(attribute, key, content) {
  let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

function setLink(rel, href) {
  let element = document.head.querySelector(`link[rel="${rel}"]`);
  if (!element) {
    element = document.createElement('link');
    element.setAttribute('rel', rel);
    document.head.appendChild(element);
  }
  element.setAttribute('href', href);
}

export default function SeoMetadata() {
  const { pathname } = useLocation();

  useEffect(() => {
    const page = publicPages[pathname];
    if (!page) {
      document.title = 'Private workspace | CoreX';
      setMeta('name', 'robots', 'noindex, nofollow');
      setMeta('property', 'og:title', document.title);
      setMeta('property', 'og:description', 'Sign in to access your private CoreX workspace.');
      setMeta('property', 'og:type', 'website');
      setMeta('name', 'twitter:card', 'summary');
      document.head.querySelector('link[rel="canonical"]')?.remove();
      return;
    }

    const canonical = `${SITE_URL}${pathname === '/' ? '/' : pathname}`;
    document.title = page.title;
    setMeta('name', 'description', page.description);
    setMeta('name', 'robots', 'index, follow');
    setMeta('property', 'og:type', page.type);
    setMeta('property', 'og:title', page.title);
    setMeta('property', 'og:description', page.description);
    setMeta('property', 'og:url', canonical);
    setMeta('property', 'og:site_name', 'CoreX Fitness Tracker');
    setMeta('property', 'og:image', SHARE_IMAGE);
    setMeta('property', 'og:image:alt', 'CoreX fitness tracker');
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', page.title);
    setMeta('name', 'twitter:description', page.description);
    setMeta('name', 'twitter:image', SHARE_IMAGE);
    setLink('canonical', canonical);
  }, [pathname]);

  return null;
}
