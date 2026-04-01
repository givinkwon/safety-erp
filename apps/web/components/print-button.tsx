"use client";

type PrintButtonProps = {
  label?: string;
  className?: string;
};

export function PrintButton({ label = "인쇄용 출력", className = "secondary-button" }: PrintButtonProps) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        window.print();
      }}
    >
      {label}
    </button>
  );
}
