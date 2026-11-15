import Link from 'next/link';
import { Compass } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export default function NotFound() {
  return (
    <div className="flex min-h-[65vh] items-center justify-center">
      <Card variant="heavy" accentTop="coral" className="max-w-lg p-6 sm:p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-ink bg-accent-yellow text-on-accent shadow-brutal-sm">
          <Compass className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-3xl font-extrabold">404: Route Not Found</h1>
        <p className="mt-2 text-sm font-medium text-secondary">
          This page does not exist. Head back to the Overview Hub to open any learning lab.
        </p>
        <div className="mt-6 flex justify-center">
          <Link href="/">
            <Button variant="primary">Return to Overview Hub</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
