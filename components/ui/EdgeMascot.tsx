'use client';

import React from 'react';

export function EdgeMascot() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 bottom-16 z-30 hidden select-none px-0 md:block md:px-6 lg:px-10"
    >
      <div className="relative mx-auto max-w-[1470px]">
        <svg
          width="124"
          height="140"
          viewBox="0 0 104 116"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="absolute -right-[64px] bottom-0 drop-shadow-[3px_4px_0px_var(--shadow-ink)] lg:-right-[86px]"
        >
          {/* Back/Top Arm hugging the container border */}
          <path
            d="M34 36 C16 32, 8 42, 16 50 C22 55, 32 50, 38 48"
            fill="var(--accent-pink)"
            stroke="var(--border-ink)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />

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

          {/* Front/Bottom Arm hugging the container border */}
          <path
            d="M34 68 C14 66, 6 77, 16 84 C23 88, 34 82, 42 78"
            fill="var(--accent-pink)"
            stroke="var(--border-ink)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />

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