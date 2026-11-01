import * as React from 'react';
import * as AvatarPrimitive from '@radix-ui/react-avatar';
import { cn } from '@/lib/utils';

export const AVATAR_COLOR_MAP: Record<string, string> = {
  A: 'bg-red-100 text-red-800 dark:bg-red-950/80 dark:text-red-300',
  B: 'bg-orange-100 text-orange-800 dark:bg-orange-950/80 dark:text-orange-300',
  C: 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300',
  D: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-950/80 dark:text-yellow-300',
  E: 'bg-lime-100 text-lime-800 dark:bg-lime-950/80 dark:text-lime-300',
  F: 'bg-green-100 text-green-800 dark:bg-green-950/80 dark:text-green-300',
  G: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300',
  H: 'bg-teal-100 text-teal-800 dark:bg-teal-950/80 dark:text-teal-300',
  I: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950/80 dark:text-cyan-300',
  J: 'bg-sky-100 text-sky-800 dark:bg-sky-950/80 dark:text-sky-300',
  K: 'bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300',
  L: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/80 dark:text-indigo-300',
  M: 'bg-violet-100 text-violet-800 dark:bg-violet-950/80 dark:text-violet-300',
  N: 'bg-purple-100 text-purple-800 dark:bg-purple-950/80 dark:text-purple-300',
  O: 'bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-950/80 dark:text-fuchsia-300',
  P: 'bg-pink-100 text-pink-800 dark:bg-pink-950/80 dark:text-pink-300',
  Q: 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300',
  R: 'bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300',
  S: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/80 dark:text-indigo-300',
  T: 'bg-teal-100 text-teal-800 dark:bg-teal-950/80 dark:text-teal-300',
  U: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300',
  V: 'bg-violet-100 text-violet-800 dark:bg-violet-950/80 dark:text-violet-300',
  W: 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300',
  X: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950/80 dark:text-cyan-300',
  Y: 'bg-purple-100 text-purple-800 dark:bg-purple-950/80 dark:text-purple-300',
  Z: 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300',
};

/**
 * Get distinct 100 bg / 800 text Tailwind color classes based on the initial letter
 */
export function getAvatarColorClass(nameOrChar?: string | null): string {
  if (!nameOrChar) {
    return AVATAR_COLOR_MAP['S'];
  }

  // Find the first alphabetical character
  const match = nameOrChar.trim().match(/[a-zA-Z]/);
  if (!match) {
    return AVATAR_COLOR_MAP['S'];
  }

  const char = match[0].toUpperCase();
  return AVATAR_COLOR_MAP[char] || AVATAR_COLOR_MAP['S'];
}

const Avatar = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Root>
>(({ className, ...props }, ref) => (
  <AvatarPrimitive.Root
    ref={ref}
    className={cn(
      'relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full select-none',
      className
    )}
    {...props}
  />
));
Avatar.displayName = AvatarPrimitive.Root.displayName;

const AvatarImage = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Image>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Image>
>(({ className, ...props }, ref) => (
  <AvatarPrimitive.Image
    ref={ref}
    className={cn('aspect-square h-full w-full', className)}
    {...props}
  />
));
AvatarImage.displayName = AvatarPrimitive.Image.displayName;

export interface AvatarFallbackProps
  extends React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Fallback> {
  name?: string | null;
}

const AvatarFallback = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Fallback>,
  AvatarFallbackProps
>(({ className, name, children, ...props }, ref) => {
  const seed =
    name ||
    (typeof children === 'string' ? children : '') ||
    '';
  const colorClass = getAvatarColorClass(seed);

  return (
    <AvatarPrimitive.Fallback
      ref={ref}
      className={cn(
        'flex h-full w-full items-center justify-center rounded-full font-medium transition-colors',
        colorClass,
        className
      )}
      {...props}
    >
      {children}
    </AvatarPrimitive.Fallback>
  );
});
AvatarFallback.displayName = AvatarPrimitive.Fallback.displayName;

export { Avatar, AvatarImage, AvatarFallback };
