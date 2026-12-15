/** Logo of a payment method. Banks without a logo file show nothing; their name is already next to it. */
export default function PaymentLogo({ type, name }: { type: string; name: string }) {
  const src =
    type === "qris" ? "/images/payment/qris.svg" : /\bbca\b|central asia/i.test(name) ? "/images/payment/bca.svg" : null;
  if (!src) return null;
  return (
    <span className="flex h-9 w-24 shrink-0 items-center justify-center border border-line bg-white">
      {/* eslint-disable-next-line @next/next/no-img-element -- small SVG, nothing to optimize */}
      <img src={src} alt="" className="h-6 w-auto" />
    </span>
  );
}
