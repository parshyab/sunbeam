import Image from "next/image";

const LOGO_SRC = "/sunbeam-logo.png";

const VARIANT_CLASS = {
  header: "h-10 w-auto max-w-[10.5rem]",
  hero: "h-40 w-auto max-w-[min(100%,14rem)] sm:h-44",
} as const;

export function SchoolLogo({
  variant = "header",
  className = "",
  priority = false,
}: {
  variant?: keyof typeof VARIANT_CLASS;
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src={LOGO_SRC}
      alt="Sunbeam World School Live"
      width={447}
      height={447}
      priority={priority}
      className={`object-contain ${VARIANT_CLASS[variant]} ${className}`}
    />
  );
}