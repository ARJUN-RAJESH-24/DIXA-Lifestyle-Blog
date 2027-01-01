import React, { useEffect, useState } from "react";
import { getAspectStyle, getImageFilter, normalizeImage, safeImageSrc } from "../lib/types";
import { resolveApiUrl } from "../lib/api";

export default function EditorialImage({
  image,
  defaultAspect,
  className = "",
  imgClassName = "",
  showCaption = false,
  onClick,
  style = {},
  fillParent = false,
}) {
  const [failed, setFailed] = useState(false);
  const img = normalizeImage(image);
  useEffect(() => {
    setFailed(false);
  }, [img.src]);
  const aspect = fillParent ? undefined : getAspectStyle(img.aspect, defaultAspect);

  const alignClass =
    img.align === "left"
      ? "mr-auto"
      : img.align === "right"
        ? "ml-auto"
        : img.align === "full"
          ? "w-full"
          : "mx-auto";

  const widthStyle = fillParent
    ? "100%"
    : img.align === "full"
      ? "100%"
      : `${Math.min(100, Math.max(20, img.widthPct || 100))}%`;

  const zoom = (img.zoom ?? 100) / 100;
  const rotate = img.rotate ?? 0;

  return (
    <figure
      className={`${fillParent ? "w-full h-full" : alignClass} max-w-full min-w-0 ${className}`}
      style={{ width: widthStyle, maxWidth: "100%", ...style }}
      onClick={onClick}
    >
      <div
        className={`relative overflow-hidden bg-[var(--color-surface)] ${
          fillParent ? "w-full h-full" : "w-full img-pop-frame"
        }`}
        style={{
          aspectRatio: aspect || undefined,
          borderRadius: img.radius ? `${img.radius}px` : undefined,
        }}
      >
        {!img.src || failed ? (
          <div className="w-full h-full min-h-[140px] flex flex-col items-center justify-center bg-gradient-to-br from-[#f6f5f2] to-[#e9e6e0] text-[#8c919b] p-4 text-center">
            <span className="ui-label text-[9px] tracking-[2px]">
              {img.alt || "Editorial Image"}
            </span>
          </div>
        ) : (
          <img
            src={resolveApiUrl(safeImageSrc(img.src))}
            alt={img.alt || ""}
            loading="lazy"
            onError={() => setFailed(true)}
            className={`w-full h-full transition-transform duration-500 ${imgClassName}`}
            style={{
              objectFit: img.fit || "cover",
              objectPosition: `${img.x ?? 50}% ${img.y ?? 50}%`,
              transform: `scale(${zoom}) rotate(${rotate}deg)`,
              transformOrigin: `${img.x ?? 50}% ${img.y ?? 50}%`,
              filter: getImageFilter(img),
            }}
          />
        )}
      </div>
      {showCaption && img.caption && (
        <figcaption className="mt-2.5 text-center text-[13px] italic text-[var(--color-muted)]">
          {img.caption}
        </figcaption>
      )}
    </figure>
  );
}
