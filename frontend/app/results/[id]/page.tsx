'use client';

import { usePredictionStore } from '@/lib/store/prediction-store';
import { ResultsDisplay } from '@/components/ResultsDisplay';
import { useEffect, useState } from 'react';
import { Spinner } from '@/components/ui/spinner';

export default function ResultsPage({ params }: { params: { id: string } }) {
  const { predictions } = usePredictionStore();
  const [prediction, setPrediction] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Find prediction by ID
    const found = predictions.find((p) => p.id === params.id);
    setPrediction(found || null);
    setIsLoading(false);
  }, [params.id, predictions]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (!prediction) {
    return (
      <div className="min-h-screen bg-background py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-2xl font-bold text-foreground mb-2">
            Prediction Not Found
          </h1>
          <p className="text-muted-foreground mb-6">
            The prediction you&apos;re looking for doesn&apos;t exist.
          </p>
          <a href="/daily-entry" className="text-primary hover:underline">
            Go to Daily Entry
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8 sm:py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-2">
            Your Health Prediction Results
          </h1>
          <p className="text-lg text-muted-foreground">
            Detailed analysis of your health risks based on your lifestyle data
          </p>
        </div>

        <ResultsDisplay prediction={prediction} />
      </div>
    </div>
  );
}
