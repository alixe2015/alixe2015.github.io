export function imageThumbUrl(url: string): string {
  if (!url.startsWith('/images/') || url.startsWith('/images/thumbs/')) {
    return url;
  }
  const rest = url.slice('/images/'.length);
  if (rest.includes('/')) return url;
  return `/images/thumbs/${rest}`;
}
