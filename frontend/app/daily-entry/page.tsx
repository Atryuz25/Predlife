'use client';

import { DailyEntryForm } from '@/components/DailyEntryForm';

export default function DailyEntryPage() {
  return (
    <div className="min-h-screen bg-background py-8 sm:py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-2">
            Daily Health Entry
          </h1>
          <p className="text-lg text-muted-foreground">
            Log your daily lifestyle data to get personalized health risk predictions
          </p>
        </div>

        <DailyEntryForm />
      </div>
    </div>
  );
}
