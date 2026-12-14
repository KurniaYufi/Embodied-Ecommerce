export default function BrandMark({ className = "h-5 lg:h-6" }: { className?: string }) {
  return (
    <span
      className={`block w-auto bg-current [mask-image:url(/logo-wordmark-mask.png)] [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain] [-webkit-mask-image:url(/logo-wordmark-mask.png)] [-webkit-mask-position:center] [-webkit-mask-repeat:no-repeat] [-webkit-mask-size:contain] ${className}`}
      style={{ aspectRatio: "640 / 105" }}
    />
  );
}
