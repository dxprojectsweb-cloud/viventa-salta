import type { ButtonHTMLAttributes } from "react";

type ButtonVariant = "primary" | "secondary" | "text";
type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant };

const variants: Record<ButtonVariant, string> = {
  primary: "border border-[var(--altora-champagne)] bg-[var(--altora-champagne)] text-[var(--altora-bordeaux)] hover:bg-[#C6A45E]",
  secondary: "border border-[var(--altora-champagne)] bg-transparent text-[var(--altora-ivory)] hover:bg-white/5",
  text: "border border-transparent bg-transparent text-[var(--altora-champagne)] underline-offset-4 hover:underline",
};

export function Button({ variant = "primary", className = "", type = "button", ...props }: Props) {
  return <button type={type} className={`inline-flex min-h-11 items-center justify-center rounded-[7px] px-5 py-3 text-sm font-semibold tracking-[.01em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--altora-champagne)] disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`} {...props} />;
}
