import React from 'react';
import Link from 'next/link';
import { Compass, Swords } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export default function NotFound() {
  return (
    <div className="flex min-h-[calc(100dvh-6rem)] w-full items-center justify-center p-4">
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border-[3px] border-ink bg-surface shadow-brutal-xl">
        <div className="h-3 w-full border-b-[3px] border-ink bg-accent-yellow" aria-hidden="true" />

        <div className="space-y-5 p-6 sm:p-8">
          <div className="flex items-center gap-2">
            <Badge variant="yellow" className="font-mono">
              404
            </Badge>
            <Badge variant="lavender">Null Pointer</Badge>
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-primary sm:text-3xl">
              We could not find that page.
            </h1>
            <p className="font-sans text-sm leading-relaxed text-secondary sm:text-base">
              That route does not point to any active data structure lab or challenge.
              Jump back to the Overview Hub or enter the Challenge Arena.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link href="/">
              <Button
                variant="primary"
                leftIcon={<Compass className="h-4 w-4" aria-hidden="true" />}
              >
                Overview Hub
              </Button>
            </Link>

            <Link href="/challenges">
              <Button
                variant="surface"
                leftIcon={<Swords className="h-4 w-4" aria-hidden="true" />}
              >
                Challenge Arena
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

