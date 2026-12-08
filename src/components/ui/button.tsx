import * as React from "react";
import { cn } from "@/lib/utils";

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
  size?: "default" | "sm" | "lg" | "icon";
};

const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
  default: "bg-[#18385a] text-white shadow-sm hover:-translate-y-px hover:bg-[#102844] hover:shadow-md",
  destructive: "bg-red-600 text-white hover:bg-red-700",
  outline: "border border-[#d7e1ed] bg-white hover:border-[#18385a] hover:bg-[#f6f7f5]",
  secondary: "bg-[#edf1ef] text-[#18385a] hover:bg-[#e2e9e5]",
  ghost: "text-[#536175] hover:bg-[#f1f3f1] hover:text-[#18385a]",
  link: "text-[#a94c37] underline-offset-4 hover:underline",
};
const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
  default: "h-11 rounded-xl px-4 py-2",
  sm: "h-9 rounded-lg px-3",
  lg: "h-12 rounded-xl px-8",
  icon: "h-10 w-10 rounded-xl",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", ...props }, ref) => (
    <button ref={ref} className={cn("inline-flex items-center justify-center text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ef765d] disabled:pointer-events-none disabled:opacity-50", variants[variant], sizes[size], className)} {...props} />
  ),
);
Button.displayName = "Button";
