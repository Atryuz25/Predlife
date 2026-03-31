'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Heart, TrendingUp, Brain, BarChart3 } from 'lucide-react';

const features = [
  {
    icon: Heart,
    title: 'Health Tracking',
    description: 'Log your daily lifestyle data and monitor your health metrics over time.',
  },
  {
    icon: Brain,
    title: 'AI Predictions',
    description: 'Get personalized disease risk predictions powered by advanced machine learning models.',
  },
  {
    icon: TrendingUp,
    title: 'Health Score',
    description: 'Receive a comprehensive health risk score with clear risk level indicators.',
  },
  {
    icon: BarChart3,
    title: 'Analytics',
    description: 'Analyze trends and patterns in your health data with interactive visualizations.',
  },
];

export default function Home() {
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-background py-12 sm:py-20 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="mb-6 flex justify-center">
              <div className="inline-flex items-center justify-center rounded-full bg-primary/10 px-4 py-2">
                <Heart className="h-5 w-5 text-primary mr-2" />
                <span className="text-sm font-medium text-primary">AI-Powered Health Analysis</span>
              </div>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-balance text-foreground mb-6">
              Predict Your Health Risks
              <span className="block text-primary">Before They Happen</span>
            </h1>

            <p className="mx-auto max-w-2xl text-lg text-muted-foreground mb-8 text-balance">
              An intelligent health risk prediction system that analyzes your lifestyle data and uses advanced machine learning to help you understand your health risks.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
              <Link href="/daily-entry">
                <Button size="lg" className="w-full sm:w-auto">
                  Get Started
                </Button>
              </Link>
              <Link href="/lab">
                <Button size="lg" variant="outline" className="w-full sm:w-auto">
                  Try ML Lab
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="bg-card py-12 sm:py-20 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
              Key Features
            </h2>
            <p className="text-lg text-muted-foreground">
              Everything you need to understand and manage your health risks
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card key={feature.title} className="p-6">
                  <div className="mb-4 inline-flex items-center justify-center rounded-lg bg-primary/10 p-3">
                    <Icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="text-xl font-semibold text-foreground mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-muted-foreground">
                    {feature.description}
                  </p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-background py-12 sm:py-20 lg:py-28">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-6">
            Ready to Take Control of Your Health?
          </h2>
          <p className="text-lg text-muted-foreground mb-8">
            Start tracking your health data today and get personalized risk predictions powered by AI.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/daily-entry">
              <Button size="lg">
                Start Tracking
              </Button>
            </Link>
            <Link href="/history">
              <Button size="lg" variant="outline">
                View Analytics
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
