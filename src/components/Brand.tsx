/** The Global Education Network emblem, as on globaleducationnetwork.no (public/favicon.svg). */
export function BrandMark({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const box = { sm: "h-7 w-7", md: "h-8 w-8", lg: "h-11 w-11" }[size];
  return <img src="/favicon.svg" alt="" aria-hidden width={40} height={40} className={`flex-shrink-0 ${box}`} />;
}

export function BrandName({ className = "" }: { className?: string }) {
  return (
    <span className={`font-semibold leading-tight tracking-tight text-text-primary ${className}`}>
      Global Education Network
    </span>
  );
}
