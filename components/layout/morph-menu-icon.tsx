'use client';

import { motion, useReducedMotion } from 'motion/react';

type Line = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  opacity: number;
};

/** Three-line icons (benji.org/morphing-icons-with-claude). Unused lines collapse to the center. */
const MENU: Line[] = [
  { x1: 4, y1: 7, x2: 20, y2: 7, opacity: 1 },
  { x1: 4, y1: 12, x2: 20, y2: 12, opacity: 1 },
  { x1: 4, y1: 17, x2: 20, y2: 17, opacity: 1 },
];

const CLOSE: Line[] = [
  { x1: 6.5, y1: 6.5, x2: 17.5, y2: 17.5, opacity: 1 },
  { x1: 17.5, y1: 6.5, x2: 6.5, y2: 17.5, opacity: 1 },
  { x1: 12, y1: 12, x2: 12, y2: 12, opacity: 0 },
];

const EASE_IN_OUT: [number, number, number, number] = [0.77, 0, 0.175, 1];
const DURATION = 0.2;

type MorphMenuIconProps = {
  open: boolean;
  className?: string;
};

export function MorphMenuIcon({ open, className }: MorphMenuIconProps) {
  const reduceMotion = useReducedMotion();
  const lines = open ? CLOSE : MENU;

  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {lines.map((line, index) => (
        <motion.line
          key={index}
          animate={line}
          transition={
            reduceMotion
              ? { duration: 0 }
              : { duration: DURATION, ease: EASE_IN_OUT }
          }
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          initial={false}
        />
      ))}
    </svg>
  );
}
