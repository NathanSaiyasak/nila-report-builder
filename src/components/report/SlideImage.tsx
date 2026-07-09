interface SlideImageProps {
  src: string;
  alt: string;
  className?: string;
  objectFit?: "cover" | "contain";
}

export function SlideImage({
  src,
  alt,
  className = "",
  objectFit = "cover",
}: SlideImageProps) {
  if (!src) return null;

  const isRemote = src.startsWith("http://") || src.startsWith("https://");

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      crossOrigin={isRemote ? "anonymous" : undefined}
      className={`${objectFit === "cover" ? "object-cover" : "object-contain"} ${className}`}
    />
  );
}
