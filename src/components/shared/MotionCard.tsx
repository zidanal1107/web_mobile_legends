"use client";

import { motion, HTMLMotionProps } from "motion/react";
import { cn } from "@/lib/utils";

interface MotionCardProps extends HTMLMotionProps<"div"> {
  delay?: number;
  selected?: boolean;
}

export function MotionCard({
  children,
  className,
  delay = 0,
  selected = false,
  ...props
}: MotionCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.4, delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      whileTap={{ scale: 0.98 }}
      className={cn(
        "mlbb-panel transition-colors duration-200",
        selected
          ? "border-[#ffe19c] ring-1 ring-[#ffe19c]/70 shadow-[0_0_24px_rgba(229,184,105,0.28)]"
          : "hover:border-[#e5b869]/70",
        className
      )}
      {...props}
    >
      {children}
    </motion.div>
  );
}