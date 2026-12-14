"use client";

import { useRef, useState } from "react";
import ProductImage from "./ProductImage";

const ZOOM = 2.5;

/** Catalog photos shipped with the site have a high-resolution twin in a `zoom` folder; uploads do not. */
function zoomSource(src: string) {
  const match = /^(\/images\/products\/[^/]+)\/([^/]+)$/.exec(src);
  return match ? `${match[1]}/zoom/${match[2]}` : null;
}

type Props = { image: string; gradient?: string; alt: string; priority?: boolean };

/** Product photo that magnifies under the mouse and follows it. Touch input keeps normal scrolling. */
export default function ZoomImage({ image, gradient, alt, priority }: Props) {
  const layer = useRef<HTMLDivElement>(null);
  const [zoomed, setZoomed] = useState(false);
  const [requested, setRequested] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const large = zoomSource(image);

  const follow = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || !layer.current) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * 100;
    const y = ((e.clientY - box.top) / box.height) * 100;
    layer.current.style.transformOrigin = `${x}% ${y}%`;
    setZoomed(true);
    setRequested(true);
  };

  return (
    <div
      className="h-full w-full overflow-hidden [@media(hover:hover)]:cursor-zoom-in"
      onPointerEnter={follow}
      onPointerMove={follow}
      onPointerLeave={() => setZoomed(false)}
    >
      <div
        ref={layer}
        className="relative h-full w-full transition-transform duration-300 ease-out"
        style={{ transform: zoomed ? `scale(${ZOOM})` : undefined }}
      >
        <ProductImage image={image} gradient={gradient} alt={alt} priority={priority} />
        {large && requested && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={large}
            alt=""
            decoding="async"
            onLoad={() => setLoaded(true)}
            className={`absolute inset-0 h-full w-full object-cover ${loaded ? "" : "invisible"}`}
          />
        )}
      </div>
    </div>
  );
}
