/** Exposé image with a calm gradient placeholder when no URL is available. */
export function Photo({ src, alt = "" }: { src: string | null | undefined; alt?: string }) {
  if (!src) return <div className="xp-img-ph" />;
   
  return <img className="xp-img" src={src} alt={alt} draggable={false} crossOrigin="anonymous" />;
}
