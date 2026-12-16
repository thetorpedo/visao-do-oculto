import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function classesGridCards(quantidade: number): string {
  if (quantidade <= 1) return "grid grid-cols-1 gap-6"
  if (quantidade === 2) return "grid grid-cols-1 md:grid-cols-2 gap-6"
  return "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
}
