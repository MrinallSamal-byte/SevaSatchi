import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** True when the user has asked the OS to minimise motion. Client-only. */
export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
}

/**
 * Scroll an element into view, honouring prefers-reduced-motion: smooth scroll
 * for most users, instant jump for those who asked to minimise motion (also
 * faster on low-end devices that stutter on long animated scrolls).
 */
export function scrollToId(id: string): void {
  if (typeof document === "undefined") return
  document.getElementById(id)?.scrollIntoView({
    behavior: prefersReducedMotion() ? "auto" : "smooth",
    block: "start",
  })
}
