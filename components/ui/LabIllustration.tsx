"use client";

import React from "react";

export type LabIllustrationKind = "stack" | "queue" | "tree" | "bst" | "hanoi";

export interface LabIllustrationProps {
  kind: LabIllustrationKind;
  className?: string;
}

export function LabIllustration({ kind, className = "h-full w-full" }: LabIllustrationProps) {
  if (kind === "stack") {
    return (
      <svg
        className={className}
        viewBox="0 0 320 185"
        role="img"
        aria-label="Cars stacked in a colorful garage"
      >
        <path
          className="fill-accent-lavender"
          d="M15 145C8 95 45 34 111 43c35 5 52-28 104-20 62 10 88 66 79 122Z"
        />
        <rect
          x="72"
          y="42"
          width="177"
          height="112"
          rx="6"
          fill="#fbf4e4"
          stroke="#2b2a26"
          strokeWidth="3"
        />
        <path
          d="M72 79h177M72 116h177M106 42v112M215 42v112"
          fill="none"
          stroke="#2b2a26"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <g>
          <path
            d="M117 91h56l11 12v10H103v-10z"
            className="fill-accent-coral"
            stroke="#2b2a26"
            strokeWidth="3"
          />
          <circle cx="119" cy="114" r="7" fill="#2b2a26" stroke="#fbf4e4" strokeWidth="2" />
          <circle cx="168" cy="114" r="7" fill="#2b2a26" stroke="#fbf4e4" strokeWidth="2" />
        </g>
        <g>
          <path
            d="M131 54h47l10 11v9h-70v-9z"
            className="fill-accent-yellow"
            stroke="#2b2a26"
            strokeWidth="3"
          />
          <circle cx="132" cy="75" r="6" fill="#2b2a26" stroke="#fbf4e4" strokeWidth="2" />
          <circle cx="176" cy="75" r="6" fill="#2b2a26" stroke="#fbf4e4" strokeWidth="2" />
        </g>
      </svg>
    );
  }

  if (kind === "queue") {
    return (
      <svg
        className={className}
        viewBox="0 0 320 185"
        role="img"
        aria-label="Cars waiting in a queue lane"
      >
        <path
          className="fill-accent-yellow"
          d="M14 150c18-70 27-122 104-122 41 0 63 23 97 26 52 4 77 42 89 96Z"
        />
        <path
          d="M26 143h268M42 105h236"
          fill="none"
          stroke="#2b2a26"
          strokeWidth="5"
          strokeLinecap="round"
        />
        {[0, 1, 2].map((n) => (
          <g key={n} transform={`translate(${62 + n * 74} ${66 + n * 9})`}>
            <path
              d="M5 25h45l10 11v12H-3V36z"
              className={n === 1 ? "fill-accent-coral" : "fill-accent-indigo"}
              stroke="#2b2a26"
              strokeWidth="3"
            />
            <circle cx="10" cy="49" r="7" fill="#2b2a26" stroke="#fbf4e4" strokeWidth="2" />
            <circle cx="47" cy="49" r="7" fill="#2b2a26" stroke="#fbf4e4" strokeWidth="2" />
            <path d="M12 25l7-11h21l8 11" stroke="#fbf4e4" strokeWidth="3" fill="none" />
          </g>
        ))}
        <path
          d="M226 43h48m-12-12 12 12-12 12"
          fill="none"
          stroke="#2b2a26"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (kind === "hanoi") {
    return (
      <svg
        className={className}
        viewBox="0 0 320 185"
        role="img"
        aria-label="Colorful Towers of Hanoi puzzle"
      >
        <path
          className="fill-accent-lavender"
          d="M13 153C31 58 65 23 135 37c54 11 77-25 130 17 28 23 35 63 38 99Z"
        />
        <path
          d="M32 151h256M77 151V61M160 151V61M243 151V61"
          fill="none"
          stroke="#2b2a26"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <g stroke="#2b2a26" strokeWidth="2.5">
          <rect className="fill-accent-coral" x="37" y="132" width="80" height="17" rx="8" />
          <rect className="fill-accent-yellow" x="46" y="113" width="62" height="17" rx="8" />
          <rect className="fill-accent-lime" x="57" y="94" width="40" height="17" rx="8" />
          <rect className="fill-accent-indigo" x="127" y="132" width="66" height="17" rx="8" />
          <rect className="fill-accent-mint" x="141" y="113" width="38" height="17" rx="8" />
          <rect className="fill-accent-pink" x="222" y="132" width="42" height="17" rx="8" />
        </g>
        <path
          d="M105 54c36-28 71-27 106 0m-12-14 12 14-18 3"
          fill="none"
          stroke="#2b2a26"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  const nodeFills = [
    "fill-accent-yellow",
    "fill-accent-coral",
    "fill-accent-indigo",
    "fill-accent-lime",
    "fill-accent-mint",
    "fill-accent-pink",
    "fill-accent-yellow",
  ];
  const coords = [
    [160, 48],
    [92, 94],
    [227, 94],
    [49, 138],
    [134, 138],
    [188, 138],
    [272, 138],
  ];
  const bstValues = [8, 3, 10, 1, 6, 9, 14];

  return (
    <svg
      className={className}
      viewBox="0 0 320 185"
      role="img"
      aria-label="A colorful branching binary tree"
    >
      <path
        className={kind === "bst" ? "fill-accent-mint" : "fill-accent-pink"}
        d="M12 154C18 84 41 39 101 48c42 6 50-32 113-18 57 13 84 62 94 124Z"
      />
      <path
        d="M160 48 92 94m68-46 67 46M92 94l-43 44m43-44 42 44m93-44-39 44m39-44 45 44"
        fill="none"
        stroke="#2b2a26"
        strokeWidth="5"
        strokeLinecap="round"
      />
      {coords.map(([x, y], i) => (
        <g key={i}>
          <circle
            className={nodeFills[i]}
            cx={x}
            cy={y}
            r={18}
            stroke="#2b2a26"
            strokeWidth="3"
          />
          <text
            x={x}
            y={y + 5}
            textAnchor="middle"
            fill="#2b2a26"
            className="font-mono text-xs font-bold"
          >
            {kind === "bst" ? bstValues[i] : String.fromCharCode(65 + i)}
          </text>
        </g>
      ))}
    </svg>
  );
}
