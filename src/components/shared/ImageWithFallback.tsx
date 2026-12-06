"use client";

import React, { useEffect, useState } from "react";
import { MediaObject, resolveMediaUrl } from "@/lib/media-url";

interface ImageWithFallbackProps
  extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, "src"> {
  src?: Partial<MediaObject> | string | null;
  fallbackSrc?: string;
}

export function ImageWithFallback({
  src,
  fallbackSrc = "/images/placeholder-mlbb.png",
  alt = "Gambar",
  onError,
  ...props
}: ImageWithFallbackProps) {
  const [imgSrc, setImgSrc] = useState<string>(() =>
    resolveMediaUrl(src, fallbackSrc)
  );

  useEffect(() => {
    setImgSrc(resolveMediaUrl(src, fallbackSrc));
  }, [src, fallbackSrc]);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...props}
      src={imgSrc || fallbackSrc}
      alt={alt}
      onError={(e) => {
        if (imgSrc !== fallbackSrc) {
          setImgSrc(fallbackSrc);
        }
        onError?.(e);
      }}
    />
  );
}