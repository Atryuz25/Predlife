'use client';

import { useHealthStore } from '@/lib/store/health-store';
import { usePredictionStore } from '@/lib/store/prediction-store';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ComposedChart } from 'recharts';
import { formatDate, getTimeAgo, getRiskColor } from '@/lib/health-utils';
import { Trash2, Eye } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import * as api from '@/lib/api';

export default function HistoryPage() {
  const { entries, deleteEntry, setEntries } = useHealthStore();
  const { predictions } = usePredictionStore();
  const [filter, setFilter] = useState<'all' | 'entries' | 'predictions'>('all');
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    const syncHistory = async () => {
      setIsSyncing(true);
      try {
        const history = await api.getHistory();
        if (history.daily_logs) {
          // Map backend logs to frontend HealthEntry shape if needed
          // For now assuming shapes match or are close enough
          const mappedEntries = history.daily_logs.map((log: any) => ({
            id: log.id || Math.random().toString(),
            date: log.date,
            age: log.age || 0,
            weight: log.weight || 0,
            height: log.height || 0,
            sleepHours: log.sleep_hours || 0,
            exerciseDuration: log.exercise_min || 0,
            waterIntake: log.water_intake || 0,
            calorieIntake: log.calorie_intake || 0,
            junkFoodConsumption: log.junk_food_days || 0,
            stressLevel: log.stress_level || 0,
            mood: log.mood || 'neutral',
            smoking: Boolean(log.smoking),
            alcoholConsumption: log.alcohol_units || 0
          }));
          setEntries(mappedEntries);
        }
      } catch (err) {
        console.error('Failed to sync history:', err);
      } finally {
        setIsSyncing(false);
      }
    };

    syncHistory();
  }, [setEntries]);

  // Prepare data for analytics
  const sortedEntries = [...entries].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const sortedPredictions = [...predictions].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  // Health Score Trend (last 30 days)
  const healthTrendData = sortedPredictions.slice(-30).map((p) => ({
    date: new Date(p.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    score: Math.round(p.healthScore),
    low: 0,
    medium: 50,
    high: 100,
  }));

  // Average Metrics by Week
  const weeklyMetrics = entries.slice(-28).reduce((acc, entry) => {
    const week = Math.floor(entries.indexOf(entry) / 7);
    if (!acc[week]) {
      acc[week] = {
        week: `Week ${week + 1}`,
        avgSleep: 0,
        avgExercise: 0,
        avgWater: 0,
        count: 0,
      };
    }
    acc[week].avgSleep += entry.sleepHours;
    acc[week].avgExercise += entry.exerciseDuration / 60;
    acc[week].avgWater += entry.waterIntake;
    acc[week].count += 1;
    return acc;
  }, {} as Record<string, any>);

  const weeklyData = Object.values(weeklyMetrics)
    .map((w) => ({
      week: w.week,
      sleep: Math.round((w.avgSleep / w.count) * 10) / 10,
      exercise: Math.round((w.avgExercise / w.count) * 10) / 10,
      water: Math.round((w.avgWater / w.count) * 10) / 10,
    }))
    .slice(-4);

  // Risk Distribution
  const riskDistribution = sortedPredictions.reduce(
    (acc, p) => {
      acc[p.riskLevel]++;
      return acc;
    },
    { low: 0, medium: 0, high: 0 }
  );

  const riskData = [
    { name: 'Low', value: riskDistribution.low, fill: '#10b981' },
    { name: 'Medium', value: riskDistribution.medium, fill: '#f59e0b' },
    { name: 'High', value: riskDistribution.high, fill: '#ef4444' },
  ];

  return (
    <div className="min-h-screen bg-background py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-2">
            Analytics & History
          </h1>
          <p className="text-lg text-muted-foreground">
            Review your health records and analyze trends over time
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 mb-8">
          {(['all', 'entries', 'predictions'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filter === tab
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-card text-foreground hover:bg-muted'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {/* Charts Section */}
        {(filter === 'all' || filter === 'predictions') && predictions.length > 0 && (
          <>
            {/* Health Score Trend */}
            <Card className="p-6 mb-8 border border-border bg-white dark:bg-slate-950">
              <h3 className="text-lg font-semibold text-foreground mb-4">
                Health Score Trend
              </h3>
              {healthTrendData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={healthTrendData}>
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
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke="#0066cc"
                      dot={{ fill: '#0066cc', r: 4 }}
                      activeDot={{ r: 6 }}
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-muted-foreground text-center py-8">No trend data available</p>
              )}
            </Card>

            {/* Risk Distribution */}
            <Card className="p-6 mb-8 border border-border bg-white dark:bg-slate-950">
              <h3 className="text-lg font-semibold text-foreground mb-4">
                Risk Level Distribution
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={riskData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="name" stroke="#6b7280" />
                  <YAxis stroke="#6b7280" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                    }}
                  />
                  <Bar dataKey="value" fill="#0066cc" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </>
        )}

        {/* Weekly Metrics */}
        {(filter === 'all' || filter === 'entries') && weeklyData.length > 0 && (
          <Card className="p-6 mb-8 border border-border bg-white dark:bg-slate-950">
            <h3 className="text-lg font-semibold text-foreground mb-4">
              Weekly Lifestyle Averages
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <ComposedChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="week" stroke="#6b7280" />
                <YAxis stroke="#6b7280" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                  }}
                />
                <Legend />
                <Bar dataKey="sleep" fill="#10b981" name="Sleep (hours)" radius={[8, 8, 0, 0]} />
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
              </ComposedChart>
            </ResponsiveContainer>
          </Card>
        )}

        {/* Health Entries Table */}
        {(filter === 'all' || filter === 'entries') && entries.length > 0 && (
          <Card className="p-6 mb-8 border border-border bg-white dark:bg-slate-950">
            <h3 className="text-lg font-semibold text-foreground mb-4">
              Health Entries ({sortedEntries.length})
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-4 font-semibold text-foreground">Date</th>
                    <th className="text-left py-3 px-4 font-semibold text-foreground">Sleep</th>
                    <th className="text-left py-3 px-4 font-semibold text-foreground">Exercise</th>
                    <th className="text-left py-3 px-4 font-semibold text-foreground">Water</th>
                    <th className="text-left py-3 px-4 font-semibold text-foreground">Stress</th>
                    <th className="text-left py-3 px-4 font-semibold text-foreground">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedEntries.slice(0, 20).map((entry) => (
                    <tr key={entry.id} className="border-b border-border hover:bg-card transition-colors">
                      <td className="py-3 px-4 text-foreground">
                        <div>
                          <p className="font-medium">{formatDate(entry.date)}</p>
                          <p className="text-xs text-muted-foreground">{getTimeAgo(entry.date)}</p>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-foreground">{entry.sleepHours}h</td>
                      <td className="py-3 px-4 text-foreground">{entry.exerciseDuration}m</td>
                      <td className="py-3 px-4 text-foreground">{entry.waterIntake} glasses</td>
                      <td className="py-3 px-4 text-foreground">{entry.stressLevel}/10</td>
                      <td className="py-3 px-4">
                        <button
                          onClick={() => deleteEntry(entry.id)}
                          className="text-destructive hover:text-destructive/80 transition-colors"
                          title="Delete entry"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* Predictions History */}
        {(filter === 'all' || filter === 'predictions') && predictions.length > 0 && (
          <Card className="p-6 mb-8 border border-border bg-white dark:bg-slate-950">
            <h3 className="text-lg font-semibold text-foreground mb-4">
              Prediction History ({sortedPredictions.length})
            </h3>
            <div className="space-y-4">
              {sortedPredictions.slice(0, 10).map((prediction) => (
                <div
                  key={prediction.id}
                  className="p-4 bg-card rounded-lg border border-border hover:border-primary transition-colors"
                >
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <h4 className="font-semibold text-foreground">
                          Score: {Math.round(prediction.healthScore)}
                        </h4>
                        <Badge
                          style={{
                            backgroundColor: getRiskColor(prediction.riskLevel),
                            color: 'white',
                          }}
                        >
                          {prediction.riskLevel.toUpperCase()}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {new Date(prediction.timestamp).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                    <Link href={`/results/${prediction.id}`}>
                      <Button variant="outline" size="sm">
                        <Eye className="mr-2 h-4 w-4" />
                        View Details
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Empty State */}
        {entries.length === 0 && predictions.length === 0 && (
          <Card className="p-12 text-center border border-border bg-white dark:bg-slate-950">
            <h3 className="text-xl font-semibold text-foreground mb-2">
              No Data Available
            </h3>
            <p className="text-muted-foreground mb-6">
              Start logging your health data to see analytics and trends.
            </p>
            <Link href="/daily-entry">
              <Button>Log Your First Entry</Button>
            </Link>
          </Card>
        )}

        {/* Action Button */}
        {entries.length > 0 && (
          <div>
            <Link href="/daily-entry">
              <Button size="lg" className="w-full">
                Log New Entry
              </Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
