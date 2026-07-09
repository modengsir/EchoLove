import Link from "next/link";
import { ButtonHTMLAttributes } from "react";

type ButtonVariant = "primary" | "secondary" | "ghost";

const variantClass: Record<ButtonVariant, string> = {
  primary: "bg-coral text-white shadow-[0_14px_30px_rgba(255,138,101,0.28)] hover:bg-[#F47452]",
  secondary: "bg-white text-coffee ring-1 ring-[#F2D6C9] hover:bg-[#FFF3EC]",
  ghost: "bg-transparent text-coffee hover:bg-white/60"
};

export function Button({
  className = "",
  variant = "primary",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return (
    <button
      className={`inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-semibold transition ${variantClass[variant]} disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      {...props}
    />
  );
}

export function ButtonLink({
  href,
  className = "",
  variant = "primary",
  children
}: {
  href: string;
  className?: string;
  variant?: ButtonVariant;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-semibold transition ${variantClass[variant]} ${className}`}
    >
      {children}
    </Link>
  );
}
