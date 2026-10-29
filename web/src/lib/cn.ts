import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// Teach tailwind-merge about the theme's color tokens so `text-ink` and
// `text-[18px]` aren't treated as the same utility.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      color: ['bg', 'surface', 'surface-2', 'line', 'ink', 'muted', 'warn'],
    },
    classGroups: {
      'font-family': ['font-display', 'font-sans'],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
