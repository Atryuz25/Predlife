'use client';

import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { PredictionResult } from '@/lib/store/prediction-store';
import { getRiskColor } from '@/lib/health-utils';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';
import Link from 'next/link';
import { Download, ArrowLeft, TrendingUp, TrendingDown, Minus, Activity, Moon } from 'lucide-react';

interface ResultsDisplayProps {
  prediction: PredictionResult;
}

export function ResultsDisplay({ prediction }: ResultsDisplayProps) {
  const riskColor = getRiskColor(prediction.riskLevel);

  const getTrendIcon = () => {
    switch (prediction.trend) {
      case 'improving': return <TrendingUp className="text-green-500 h-6 w-6" />;
      case 'worsening': return <TrendingDown className="text-red-500 h-6 w-6" />;
      default: return <Minus className="text-gray-400 h-6 w-6" />;
    }
  };

  const getTrendText = () => {
    switch (prediction.trend) {
      case 'improving': return 'Improving';
      case 'worsening': return 'Worsening';
      default: return 'Stable';
    }
  };

  const diseaseChartData = prediction.predictedDiseases.map((disease) => ({
    name: disease.name,
    probability: Math.round(disease.probability),
  }));

  const featureData = prediction.featureImportance.map((item) => ({
    feature: item.feature.substring(0, 3),
    importance: Math.round(item.importance * 100),
  }));

  const downloadResults = () => {
    const resultsText = `
HEALTH RISK PREDICTION RESULTS
==============================
Generated: ${new Date(prediction.timestamp).toLocaleDateString()}

HEALTH SCORE: ${Math.round(prediction.healthScore)}/100
TREND: ${getTrendText().toUpperCase()}
RISK LEVEL: ${prediction.riskLevel.toUpperCase()}
ACTIVITY: ${prediction.activityLevel?.toUpperCase() || 'N/A'}
SLEEP DISORDER: ${prediction.sleepDisorder?.toUpperCase() || 'N/A'}
CONFIDENCE: ${(prediction.confidence * 100).toFixed(1)}%

PREDICTED DISEASE RISKS:
${prediction.predictedDiseases
  .sort((a, b) => b.probability - a.probability)
  .map((d) => `- ${d.name}: ${Math.round(d.probability)}%`)
  .join('\n')}

RECOMMENDATIONS:
${prediction.recommendations.map((r) => `- ${r}`).join('\n')}

Note: This is an AI-based prediction. Always consult with healthcare professionals for medical advice.
    `.trim();

    const element = document.createElement('a');
    element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(resultsText));
    element.setAttribute('download', `health-prediction-${prediction.id}.txt`);
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <Link href="/daily-entry">
        <Button variant="outline" size="sm">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Entry
        </Button>
      </Link>

      {/* Health Score Card */}
      <Card className="p-8 bg-gradient-to-br from-card to-background relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-center justify-between gap-8">
          {/* Circular Progress */}
          <div className="relative">
            <div className="relative w-48 h-48">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 200 200">
                {/* Background circle */}
                <circle
                  cx="100"
                  cy="100"
                  r="90"
                  fill="none"
                  stroke="#e5e7eb"
                  strokeWidth="12"
                />
                {/* Progress circle */}
                <circle
                  cx="100"
                  cy="100"
                  r="90"
                  fill="none"
                  stroke={riskColor}
                  strokeWidth="12"
                  strokeDasharray={`${(prediction.healthScore / 100) * 565.48} 565.48`}
                  strokeLinecap="round"
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-5xl font-bold text-foreground">
                  {Math.round(prediction.healthScore)}
                </span>
                <span className="text-sm text-muted-foreground">/ 100</span>
              </div>
            </div>
            {/* Trend Badge */}
            <div className="absolute -top-2 -right-2 bg-background border border-border p-2 rounded-full shadow-lg flex items-center justify-center">
              {getTrendIcon()}
            </div>
          </div>

          {/* Info */}
          <div className="flex-1 space-y-6">
            <div className="flex flex-wrap gap-2 mb-4">
              {prediction.activityLevel && (
                <Badge variant="secondary" className="bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400">
                  <Activity className="w-3 h-3 mr-1" />
                  {prediction.activityLevel}
                </Badge>
              )}
              {prediction.sleepDisorder && (
                <Badge variant="secondary" className="bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400">
                  <Moon className="w-3 h-3 mr-1" />
                   {prediction.sleepDisorder}
                </Badge>
              )}
            </div>

            <div>
              <h2 className="text-2xl font-semibold text-foreground mb-2 flex items-center gap-2">
                Health Status
                <span className="text-sm font-normal text-muted-foreground ml-2">
                  ({getTrendText()} trend)
                </span>
              </h2>
              <p className="text-muted-foreground">
                Your 7-day health trend is {getTrendText().toLowerCase()} based on daily logs.
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-foreground font-medium">Risk Level:</span>
                <Badge
                  className="px-3 py-1"
                  style={{
                    backgroundColor: riskColor,
                    color: 'white',
                  }}
                >
                  {prediction.riskLevel.toUpperCase()}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-foreground font-medium">Model Confidence:</span>
                <span className="text-lg font-semibold text-primary">
                  {(prediction.confidence * 100).toFixed(1)}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Disease Risk Chart */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4">
          Predicted Disease Risks
        </h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={diseaseChartData}>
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
            <Bar dataKey="probability" fill="#0066cc" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      {/* Feature Importance */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4">
          Key Health Factors
        </h3>
        <ResponsiveContainer width="100%" height={300}>
          <RadarChart data={featureData}>
            <PolarGrid stroke="#e5e7eb" />
            <PolarAngleAxis dataKey="feature" stroke="#6b7280" />
            <PolarRadiusAxis angle={90} domain={[0, 100]} stroke="#6b7280" />
            <Radar
              name="Importance"
              dataKey="importance"
              stroke="#0066cc"
              fill="#0066cc"
              fillOpacity={0.6}
            />
          </RadarChart>
        </ResponsiveContainer>
      </Card>

      {/* Recommendations */}
      <Card className="p-6 bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800">
        <h3 className="text-lg font-semibold text-foreground mb-4">
          Personalized Recommendations
        </h3>
        <ul className="space-y-3">
          {prediction.recommendations.map((recommendation, index) => (
            <li key={index} className="flex gap-3">
              <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center text-sm font-semibold">
                {index + 1}
              </span>
              <span className="text-foreground">{recommendation}</span>
            </li>
          ))}
        </ul>
      </Card>

      {/* Disease Details */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4">
          Detailed Disease Assessment
        </h3>
        <div className="space-y-4">
          {prediction.predictedDiseases
            .sort((a, b) => b.probability - a.probability)
            .map((disease) => (
              <div
                key={disease.name}
                className="p-4 bg-card rounded-lg border border-border"
              >
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold text-foreground">{disease.name}</h4>
                  <span className="text-sm font-medium text-primary">
                    {Math.round(disease.probability)}% Risk
                  </span>
                </div>
                <div className="w-full bg-border rounded-full h-2">
                  <div
                    className="bg-primary h-2 rounded-full"
                    style={{ width: `${Math.min(disease.probability, 100)}%` }}
                  />
                </div>
              </div>
            ))}
        </div>
      </Card>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-4">
        <Link href="/daily-entry" className="flex-1">
          <Button size="lg" className="w-full">
            Log New Entry
          </Button>
        </Link>
        <Button
          size="lg"
          variant="outline"
          onClick={downloadResults}
          className="flex-1"
        >
          <Download className="mr-2 h-4 w-4" />
          Download Results
        </Button>
      </div>

      {/* Disclaimer */}
      <div className="text-sm text-muted-foreground text-center p-4 bg-card rounded-lg border border-border">
        <p>
          <strong>Disclaimer:</strong> This AI-based prediction is for informational purposes only. 
          Always consult with healthcare professionals for medical diagnosis and treatment.
        </p>
      </div>
    </div>
  );
}
