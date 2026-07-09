import { InputHTMLAttributes } from "react";

export function Input({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`min-h-12 w-full rounded-2xl border border-[#F2D6C9] bg-white px-4 text-sm text-coffee outline-none transition placeholder:text-[#A1887F] focus:border-coral focus:ring-4 focus:ring-[#FFB59F]/30 ${className}`}
      {...props}
    />
  );
}
