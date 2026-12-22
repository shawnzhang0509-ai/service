import { useEffect } from 'react';

const SITE = 'https://www.nztradehub.com';

/** Tab title and canonical address. The title in index.html is what shows until this runs. */
export function usePageHead(title: string, path: string) {
  useEffect(() => {
    document.title = `${title} | NZ Trade Hub`;
    let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'canonical';
      document.head.append(link);
    }
    link.href = SITE + path;
  }, [title, path]);
}
