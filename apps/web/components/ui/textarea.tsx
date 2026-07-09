import { TextareaHTMLAttributes } from "react";

export function Textarea({ className = "", ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`min-h-28 w-full rounded-2xl border border-[#F2D6C9] bg-white px-4 py-3 text-sm text-coffee outline-none transition placeholder:text-[#A1887F] focus:border-coral focus:ring-4 focus:ring-[#FFB59F]/30 ${className}`}
      {...props}
    />
  );
}
