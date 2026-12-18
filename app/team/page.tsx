import Image from 'next/image';
import React from 'react';

interface TeamMember {
  name: string;
  firstName: string;
  role: string;
  badgeLabel: string;
  topBg: string;
  bottomBg: string;
  photo?: string;
  cardRotate: string;
  stringHeight: string;
  stringOffset: string;
}

const TEAM_MEMBERS: TeamMember[] = [
  {
    name: 'Christianna Angeli Tarroza',
    firstName: 'Christianna',
    role: 'Lead Developer',
    badgeLabel: 'Lead',
    topBg: 'bg-accent-lavender',
    bottomBg: 'bg-accent-yellow text-on-accent',
    photo: '/team/yanah.png',
    cardRotate: 'lg:-rotate-1',
    stringHeight: 'h-12',
    stringOffset: 'lg:mt-[11px]',
  },
  {
    name: 'Vittorio Luis Polo',
    firstName: 'Vittorio',
    role: 'Developer',
    badgeLabel: 'Dev',
    topBg: 'bg-surface-muted',
    bottomBg: 'bg-accent-mint text-on-accent',
    photo: '/team/vittorio.png',
    cardRotate: 'lg:rotate-1',
    stringHeight: 'h-24',
    stringOffset: 'lg:mt-[17px]',
  },
  {
    name: 'John Patrick Buslon',
    firstName: 'John Patrick',
    role: 'UI/UX Designer',
    badgeLabel: 'UI/UX',
    topBg: 'bg-accent-yellow',
    bottomBg: 'bg-accent-pink text-on-accent',
    photo: '/team/jp.png',
    cardRotate: 'lg:-rotate-1',
    stringHeight: 'h-16',
    stringOffset: 'lg:mt-[17px]',
  },
  {
    name: 'Tricia Mae Florendo',
    firstName: 'Tricia',
    role: 'UI/UX Designer',
    badgeLabel: 'UI/UX',
    topBg: 'bg-accent-mint',
    bottomBg: 'bg-accent-lavender text-on-accent',
    photo: '/team/tricia.png',
    cardRotate: 'lg:rotate-1',
    stringHeight: 'h-20',
    stringOffset: 'lg:mt-[11px]',
  },
];

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export default function TeamPage() {
  return (
    <div className="mx-auto flex min-h-full w-full max-w-6xl flex-col items-center justify-center space-y-6 py-6">
      {/* Single-Line Header with only TEAM highlighted in indigo */}
      <div className="flex flex-col items-center space-y-2.5 text-center">
        <h1 className="flex flex-wrap items-center justify-center gap-3 font-display text-3xl font-extrabold uppercase leading-none tracking-[0.06em] text-primary md:text-5xl">
          <span>MEET THE</span>
          <span className="inline-block border-[3px] border-ink bg-accent-indigo px-4 py-1 text-white shadow-[4px_4px_0_0_var(--color-ink,theme(colors.ink))]">
            TEAM.
          </span>
        </h1>

        <p className="max-w-md font-sans text-sm text-secondary md:text-base">
          The builders behind the DSA Learning Platform.
        </p>
      </div>

      {/* Hanging Wire + Cards */}
      <div className="relative w-full">
        {/* Sagging horizontal wire along the top edge (desktop only) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1000 32"
          preserveAspectRatio="none"
          className="pointer-events-none absolute top-0 left-0 hidden h-8 w-full lg:block"
        >
          <path
            d="M 0 4 Q 500 32 1000 4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            className="text-ink/80"
          />
        </svg>

        {/* Horizontally Centered 4-Card Grid */}
        <div className="mx-auto grid w-full grid-cols-1 justify-items-center gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:items-start">
          {TEAM_MEMBERS.map((member) => (
            <div
              key={member.name}
              className="relative flex w-full max-w-[270px] flex-col items-center"
            >
              {/* Vertical hanging string starting flush at top-0 wire (desktop only) */}
              <div
                aria-hidden="true"
                className={`relative z-10 hidden flex-col items-center lg:flex ${member.stringOffset}`}
              >
                <div className={`w-[2px] bg-ink/80 ${member.stringHeight}`} />
                <div className="-mb-3 h-4 w-3 rounded-t-sm border-2 border-ink bg-canvas shadow-[1px_1px_0_0_var(--color-ink,theme(colors.ink))]" />
              </div>

              <article
                className={`flex w-full flex-col overflow-hidden rounded-[1.75rem] border-[3px] border-ink bg-surface shadow-brutal-lg transition-transform hover:rotate-0 hover:-translate-y-1 motion-reduce:transition-none ${member.cardRotate}`}
              >
                {/* Upper badge area with lanyard slot & subtle grid */}
                <div
                  className={`relative flex h-72 flex-col items-center justify-end overflow-hidden border-b-[3px] border-ink px-3 pt-10 pb-0 ${member.topBg}`}
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, rgba(0,0,0,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.08) 1px, transparent 1px)',
                    backgroundSize: '36px 36px',
                  }}
                >
                  {/* Punched lanyard slot */}
                  <div
                    aria-hidden="true"
                    className="absolute top-3.5 left-1/2 h-3.5 w-14 -translate-x-1/2 rounded-full border-2 border-ink bg-canvas"
                  />

                  {/* Portrait flush to bottom */}
                  {member.photo ? (
                    <div className="relative h-56 w-full">
                      <Image
                        src={member.photo}
                        alt={member.name}
                        fill
                        sizes="(max-width: 1024px) 100vw, 320px"
                        className="object-contain object-bottom"
                      />
                    </div>
                  ) : (
                    <div
                      aria-hidden="true"
                      className="mb-8 flex h-32 w-32 items-center justify-center rounded-2xl border-[3px] border-ink bg-surface font-display text-3xl font-bold text-primary shadow-brutal-sm"
                    >
                      {getInitials(member.name)}
                    </div>
                  )}
                </div>

                {/* Stepped Role Tab + Solid Color Block */}
                <div className={`relative flex flex-1 flex-col justify-between px-5 pt-7 pb-6 ${member.bottomBg}`}>
                  <div
                    className={`absolute -top-6 left-4 inline-flex items-center gap-1.5 rounded-t-xl border-[3px] border-b-0 border-ink px-3.5 py-1 text-xs font-bold ${member.bottomBg}`}
                  >
                    <span>{member.badgeLabel}</span>
                    <span aria-hidden="true" className="h-2 w-2 rounded-full bg-current" />
                  </div>

                  <div>
                    <h2 className="font-display whitespace-nowrap text-lg font-bold leading-tight tracking-tight sm:text-xl lg:text-[15px] xl:text-[19px] 2xl:text-2xl">
                      {member.firstName}
                    </h2>
                    <p className="mt-0.5 font-subheading text-xs font-semibold opacity-90">
                      {member.name}
                    </p>
                    <p className="font-sans text-[11px] opacity-75">
                      {member.role}
                    </p>
                  </div>

                  <p className="mt-8 font-mono text-[10px] font-bold uppercase tracking-wider opacity-75">
                    KRBY.GO
                  </p>
                </div>
              </article>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}