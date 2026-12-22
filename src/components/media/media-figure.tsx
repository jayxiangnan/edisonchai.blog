export function MediaFigure({ src, alt, caption }: { src: string; alt: string; caption?: string }) {
  if (!src) return null;
  return (
    <figure className="media-figure">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} loading="lazy" />
      {(caption || alt) && <figcaption>{caption || alt}</figcaption>}
    </figure>
  );
}
