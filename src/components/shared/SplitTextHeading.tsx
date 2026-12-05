"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { cn } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger);

interface SplitTextHeadingProps {
  text: string;
  as?: "h1" | "h2" | "h3";
  className?: string;
  highlightWords?: string[];
}

export function SplitTextHeading({
  text,
  as: Tag = "h2",
  className,
  highlightWords = [],
}: SplitTextHeadingProps) {
  const containerRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const ctx = gsap.context(() => {
      const words = el.querySelectorAll(".split-word-inner");

      gsap.fromTo(
        words,
        { yPercent: 110, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.65,
          stagger: 0.06,
          ease: "power3.out",
          scrollTrigger: {
            trigger: el,
            start: "top 88%",
            once: true,
          },
        }
      );
    }, containerRef);

    return () => ctx.revert();
  }, [text]);

  const words = text.split(" ");

  return (
    <Tag
      ref={containerRef}
      className={cn(
        "font-[var(--font-display)] uppercase tracking-wide leading-tight",
        className
      )}
    >
      {words.map((word, idx) => {
        const isHighlight = highlightWords.some(
          (hw) => hw.toLowerCase() === word.replace(/[^a-zA-Z0-9]/g, "").toLowerCase()
        );
        return (
          <span
            key={`${word}-${idx}`}
            className="inline-block overflow-hidden align-top mr-[0.28em]"
          >
            <span
              className={cn(
                "split-word-inner inline-block",
                isHighlight &&
                  "bg-gradient-to-b from-[#ffe19c] to-[#c8923c] bg-clip-text text-transparent"
              )}
            >
              {word}
            </span>
          </span>
        );
      })}
    </Tag>
  );
}