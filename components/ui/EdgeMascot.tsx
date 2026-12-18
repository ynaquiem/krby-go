'use client';

import React, { useEffect, useState } from 'react';

export function EdgeMascot() {
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const onScroll = () => setScrollY(window.scrollY);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Controls how fast and how far the arms pull while scrolling
  const speed = 0.035;
  const maxAngle = 16; // degrees of up/down swing

  // Alternating hand-over-hand pulling motion
  const topArmRotate = Math.sin(scrollY * speed) * maxAngle;
  const bottomArmRotate = Math.sin(scrollY * speed + Math.PI) * maxAngle;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 block select-none px-0 md:bottom-4 md:px-6 lg:bottom-8 lg:px-10"
    >
      <div className="relative mx-auto max-w-[1470px]">
        <svg
          width="124"
          height="140"
          viewBox="0 0 104 116"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="absolute -right-[14px] bottom-0 origin-bottom-right scale-50 drop-shadow-[3px_4px_0px_var(--shadow-ink)] md:-right-[18px] md:scale-[0.65] lg:-right-[28px] lg:scale-75 xl:-right-[42px] xl:scale-90"
        >
          {/* Back/Top Arm pivoting from shoulder to pull the border like a rope */}
          <g transform={`rotate(${topArmRotate} 38 44)`}>
            <path
              d="M34 36 C16 32, 8 42, 16 50 C22 55, 32 50, 38 48"
              fill="var(--accent-pink)"
              stroke="var(--border-ink)"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </g>

          {/* Back Foot */}
          <ellipse
            cx="44"
            cy="96"
            rx="15"
            ry="9"
            transform="rotate(-14 44 96)"
            fill="var(--accent-coral)"
            stroke="var(--border-ink)"
            strokeWidth="3.5"
          />

          {/* Round Puff Body */}
          <circle
            cx="58"
            cy="62"
            r="34"
            fill="var(--accent-pink)"
            stroke="var(--border-ink)"
            strokeWidth="3.5"
          />

          {/* Eyes */}
          <ellipse cx="44" cy="54" rx="3.2" ry="6.5" fill="var(--border-ink)" />
          <ellipse cx="57" cy="54" rx="3.2" ry="6.5" fill="var(--border-ink)" />
          {/* Eye Highlights */}
          <circle cx="43.5" cy="51.2" r="1.4" fill="#FFFFFF" />
          <circle cx="56.5" cy="51.2" r="1.4" fill="#FFFFFF" />

          {/* Rosy Cheeks */}
          <ellipse cx="36" cy="63" rx="4.5" ry="2.6" fill="var(--accent-coral)" />
          <ellipse cx="65" cy="63" rx="4.5" ry="2.6" fill="var(--accent-coral)" />

          {/* Happy Smile */}
          <path
            d="M47 64 Q50.5 69 54 64"
            stroke="var(--border-ink)"
            strokeWidth="2.8"
            strokeLinecap="round"
            fill="none"
          />

          {/* Front/Bottom Arm pivoting opposite to top arm */}
          <g transform={`rotate(${bottomArmRotate} 40 74)`}>
            <path
              d="M34 68 C14 66, 6 77, 16 84 C23 88, 34 82, 42 78"
              fill="var(--accent-pink)"
              stroke="var(--border-ink)"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </g>

          {/* Front Foot */}
          <ellipse
            cx="68"
            cy="98"
            rx="16"
            ry="9"
            transform="rotate(10 68 98)"
            fill="var(--accent-coral)"
            stroke="var(--border-ink)"
            strokeWidth="3.5"
          />
        </svg>
      </div>
    </div>
  );
}