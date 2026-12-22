import { readManifest } from "@/lib/media";

export function MediaFigure({ src, alt, caption }: { src: string; alt: string; caption?: string }) {
  const asset = readManifest().find((x) => x.path === src);
  return (
    <figure className="media-figure">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} loading="lazy" />
      {(caption || alt) && <figcaption>{caption || alt}</figcaption>}
      {asset ? <span className="sr-only" aria-hidden="true">{asset.type}</span> : null}
    </figure>
  );
}
