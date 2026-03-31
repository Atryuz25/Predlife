'use client';

import { useHealthStore } from '@/lib/store/health-store';
import { usePredictionStore } from '@/lib/store/prediction-store';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Heart, TrendingUp, AlertCircle, CheckCircle } from 'lucide-react';
import Link from 'next/link';
import { getRiskColor } from '@/lib/health-utils';

export default function DashboardPage() {
  const { entries } = useHealthStore();
  const { predictions } = usePredictionStore();

  const latestPrediction = predictions.length > 0 ? predictions[predictions.length - 1] : null;
  const latestEntry = entries.length > 0 ? entries[entries.length - 1] : null;

  // Chart data for health score trend
  const healthScoreTrendData = predictions.slice(-7).map((p) => ({
    date: new Date(p.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    score: Math.round(p.healthScore),
  }));

  // Chart data for lifestyle metrics
  const lifestyleData = entries.slice(-7).map((e) => ({
    date: new Date(e.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    sleep: e.sleepHours,
    exercise: Math.min(e.exerciseDuration / 60, 10), // Convert to hours, max 10 for chart
    water: e.waterIntake,
  }));

  return (
    <div className="min-h-screen bg-background py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-2">
            Health Dashboard
          </h1>
          <p className="text-lg text-muted-foreground">
            Track your health metrics and view your predictions
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          {/* Health Score Card */}
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground">Current Health Score</h3>
              <Heart className="h-5 w-5 text-primary fill-primary" />
            </div>
            {latestPrediction ? (
              <>
                <p className="text-3xl font-bold text-primary mb-1">
                  {Math.round(latestPrediction.healthScore)}
                </p>
                <Badge
                  style={{
                    backgroundColor: getRiskColor(latestPrediction.riskLevel),
                    color: 'white',
                  }}
                >
                  {latestPrediction.riskLevel.toUpperCase()}
                </Badge>
              </>
            ) : (
              <p className="text-muted-foreground">No data yet</p>
            )}
          </Card>

          {/* Total Entries */}
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground">Total Entries</h3>
              <CheckCircle className="h-5 w-5 text-success fill-success" />
            </div>
            <p className="text-3xl font-bold text-foreground">
              {entries.length}
            </p>
            <p className="text-sm text-muted-foreground">health records logged</p>
          </Card>

          {/* Total Predictions */}
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground">Predictions</h3>
              <TrendingUp className="h-5 w-5 text-primary" />
            </div>
            <p className="text-3xl font-bold text-foreground">
              {predictions.length}
            </p>
            <p className="text-sm text-muted-foreground">AI predictions generated</p>
          </Card>

          {/* Risk Status */}
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground">Latest Risk</h3>
              <AlertCircle className="h-5 w-5 text-warning" />
            </div>
            {latestPrediction ? (
              <>
                <p className="text-2xl font-bold mb-2">
                  {latestPrediction.predictedDiseases[0]?.name || 'N/A'}
                </p>
                <p className="text-sm text-muted-foreground">
                  {Math.round(latestPrediction.predictedDiseases[0]?.probability || 0)}% risk
                </p>
              </>
            ) : (
              <p className="text-muted-foreground">No data yet</p>
            )}
          </Card>
        </div>

        {/* Charts */}
        {predictions.length > 0 && (
          <>
            {/* Health Score Trend */}
            <Card className="p-6 mb-8">
              <h3 className="text-lg font-semibold text-foreground mb-4">
                Health Score Trend
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={healthScoreTrendData}>
                  <defs>
                    <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0066cc" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#0066cc" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="date" stroke="#6b7280" />
                  <YAxis stroke="#6b7280" domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#0066cc"
                    fillOpacity={1}
                    fill="url(#colorScore)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </Card>

            {/* Lifestyle Metrics */}
            {lifestyleData.length > 0 && (
              <Card className="p-6 mb-8">
                <h3 className="text-lg font-semibold text-foreground mb-4">
                  Lifestyle Metrics
                </h3>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={lifestyleData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="date" stroke="#6b7280" />
                    <YAxis stroke="#6b7280" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        border: '1px solid #e5e7eb',
                        borderRadius: '8px',
                      }}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="sleep"
                      stroke="#10b981"
                      name="Sleep (hours)"
                      strokeWidth={2}
                    />
                    <Line
                      type="monotone"
                      dataKey="exercise"
                      stroke="#0066cc"
                      name="Exercise (hours)"
                      strokeWidth={2}
                    />
                    <Line
                      type="monotone"
                      dataKey="water"
                      stroke="#f59e0b"
                      name="Water (glasses)"
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </Card>
            )}
          </>
        )}

        {/* Latest Recommendations */}
        {latestPrediction && (
          <Card className="p-6 bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800 mb-8">
            <h3 className="text-lg font-semibold text-foreground mb-4">
              Latest Recommendations
            </h3>
            <ul className="space-y-2">
              {latestPrediction.recommendations.slice(0, 3).map((rec, index) => (
                <li key={index} className="flex items-start gap-3">
                  <span className="text-primary font-semibold">•</span>
                  <span className="text-foreground">{rec}</span>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {/* Empty State */}
        {entries.length === 0 && (
          <Card className="p-12 text-center">
            <Heart className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
            <h3 className="text-xl font-semibold text-foreground mb-2">
              No Health Data Yet
            </h3>
            <p className="text-muted-foreground mb-6">
              Start logging your daily health data to see predictions and analytics.
            </p>
            <Link href="/daily-entry">
              <Button>Log Your First Entry</Button>
            </Link>
          </Card>
        )}

        {/* Action Buttons */}
        {entries.length > 0 && (
          <div className="flex flex-col sm:flex-row gap-4">
            <Link href="/daily-entry" className="flex-1">
              <Button size="lg" className="w-full">
                Log New Entry
              </Button>
            </Link>
            <Link href="/history" className="flex-1">
              <Button size="lg" variant="outline" className="w-full">
                View Full Analytics
              </Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
