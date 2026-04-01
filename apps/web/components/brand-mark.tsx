import { BRAND } from "@/lib/brand";

type BrandMarkProps = {
  subtitle?: string;
  size?: "sm" | "md";
};

export function BrandMark({ subtitle, size = "md" }: BrandMarkProps) {
  return (
    <div className={`brand-mark brand-mark-${size}`}>
      <div className="brand-mark-emblem" aria-hidden="true">
        <span>안</span>
      </div>
      <div className="brand-mark-copy">
        <strong>{BRAND.organizationName}</strong>
        <span>{subtitle ?? BRAND.systemName}</span>
      </div>
    </div>
  );
}
