'use client';
import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';
import { Upload, Download } from 'lucide-react';
import { getRiskColor } from '@/lib/health-utils';
import { usePredictionStore } from '@/lib/store/prediction-store';
import * as api from '@/lib/api';

export default function LabPage() {
  const [activeTab, setActiveTab] = useState('manual');
  const [manualData, setManualData] = useState({
    age: 30,
    weight: 70,
    height: 175,
    sleepHours: 8,
    exerciseDuration: 30,
    waterIntake: 6,
    calorieIntake: 2000,
    junkFoodConsumption: 0,
    stressLevel: 5,
    mood: 'neutral',
    smoking: false,
    alcoholConsumption: 0,
  });

  const [manualResult, setManualResult] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvResults, setCsvResults] = useState<any[]>([]);
  const { addPrediction } = usePredictionStore();

  const handleManualPrediction = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await api.predict(manualData);
      setManualResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect to ML backend.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCSVUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.name.endsWith('.csv')) {
      setCsvFile(file);
      setCsvResults([]);
    }
  };

  const processCSV = async () => {
    if (!csvFile) return;
    setIsLoading(true);
    setError(null);
    try {
      const response = await api.predictBatch(csvFile);
      setCsvResults(response.results);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Batch prediction failed.');
    } finally {
      setIsLoading(false);
    }
  };





  const downloadCSVResults = () => {
    if (csvResults.length === 0) return;

    const headers = ['Row', 'Health Score', 'Risk Level', 'Trend', 'Cardio %', 'Diabetes %', 'Sleep Disorder', 'Activity'];
    const rows = csvResults.map((r: any) => [
      r.row,
      r.healthScore,
      r.riskLevel,
      r.trend,
      r.cardioProb,
      r.diabetesProb,
      r.sleepDisorder,
      r.activityLevel,
    ]);

    const csv = [headers, ...rows].map((row) => row.join(',')).join('\n');

    const element = document.createElement('a');
    element.setAttribute('href', 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv));
    element.setAttribute('download', `health-predictions-${Date.now()}.csv`);
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };


  return (
    <div className="min-h-screen bg-background py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-2">
            ML Prediction Lab
          </h1>
          <p className="text-lg text-muted-foreground">
            Test the machine learning model with custom inputs and batch processing
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="manual">Manual Input</TabsTrigger>
            <TabsTrigger value="batch">Batch Upload</TabsTrigger>
          </TabsList>

          {/* Manual Input Tab */}
          <TabsContent value="manual" className="space-y-6">
            <div className="grid lg:grid-cols-2 gap-8">
              {/* Input Form */}
              <Card className="p-6 h-fit">
                <h3 className="text-lg font-semibold text-foreground mb-6">
                  Enter Health Data
                </h3>

                <div className="space-y-6">
                  {/* Basic Info */}
                  <div>
                    <h4 className="font-medium text-foreground mb-3">Basic Information</h4>
                    <div className="space-y-3">
                      <div>
                        <Label className="mb-2 block">Age: {manualData.age}</Label>
                        <Slider
                          value={[manualData.age]}
                          onValueChange={([v]) => setManualData({ ...manualData, age: v })}
                          min={18}
                          max={100}
                          step={1}
                        />
                      </div>
                      <div>
                        <Label className="mb-2 block">Weight (kg): {manualData.weight.toFixed(1)}</Label>
                        <Slider
                          value={[manualData.weight]}
                          onValueChange={([v]) => setManualData({ ...manualData, weight: v })}
                          min={20}
                          max={200}
                          step={0.5}
                        />
                      </div>
                      <div>
                        <Label className="mb-2 block">Height (cm): {manualData.height}</Label>
                        <Slider
                          value={[manualData.height]}
                          onValueChange={([v]) => setManualData({ ...manualData, height: v })}
                          min={100}
                          max={220}
                          step={1}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Lifestyle */}
                  <div>
                    <h4 className="font-medium text-foreground mb-3">Lifestyle</h4>
                    <div className="space-y-3">
                      <div>
                        <Label className="mb-2 block">Sleep (hours): {manualData.sleepHours.toFixed(1)}</Label>
                        <Slider
                          value={[manualData.sleepHours]}
                          onValueChange={([v]) => setManualData({ ...manualData, sleepHours: v })}
                          min={0}
                          max={24}
                          step={0.5}
                        />
                      </div>
                      <div>
                        <Label className="mb-2 block">Exercise (min): {manualData.exerciseDuration}</Label>
                        <Slider
                          value={[manualData.exerciseDuration]}
                          onValueChange={([v]) => setManualData({ ...manualData, exerciseDuration: v })}
                          min={0}
                          max={480}
                          step={15}
                        />
                      </div>
                      <div>
                        <Label className="mb-2 block">Water (glasses): {manualData.waterIntake.toFixed(1)}</Label>
                        <Slider
                          value={[manualData.waterIntake]}
                          onValueChange={([v]) => setManualData({ ...manualData, waterIntake: v })}
                          min={0}
                          max={20}
                          step={0.5}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Diet & Health */}
                  <div>
                    <h4 className="font-medium text-foreground mb-3">Health Factors</h4>
                    <div className="space-y-3">
                      <div>
                        <Label className="mb-2 block">Calories: {manualData.calorieIntake}</Label>
                        <Slider
                          value={[manualData.calorieIntake]}
                          onValueChange={([v]) => setManualData({ ...manualData, calorieIntake: v })}
                          min={500}
                          max={5000}
                          step={100}
                        />
                      </div>
                      <div>
                        <Label className="mb-2 block">Junk Food Days: {manualData.junkFoodConsumption}</Label>
                        <Slider
                          value={[manualData.junkFoodConsumption]}
                          onValueChange={([v]) => setManualData({ ...manualData, junkFoodConsumption: v })}
                          min={0}
                          max={7}
                          step={1}
                        />
                      </div>
                      <div>
                        <Label className="mb-2 block">Stress Level: {manualData.stressLevel}</Label>
                        <Slider
                          value={[manualData.stressLevel]}
                          onValueChange={([v]) => setManualData({ ...manualData, stressLevel: v })}
                          min={1}
                          max={10}
                          step={1}
                        />
                      </div>
                      <div>
                        <Label className="mb-2 block">Alcohol (units/week): {manualData.alcoholConsumption}</Label>
                        <Slider
                          value={[manualData.alcoholConsumption]}
                          onValueChange={([v]) => setManualData({ ...manualData, alcoholConsumption: v })}
                          min={0}
                          max={50}
                          step={1}
                        />
                      </div>
                    </div>
                  </div>

                  <Button
                    onClick={handleManualPrediction}
                    disabled={isLoading}
                    size="lg"
                    className="w-full"
                  >
                    {isLoading ? (
                      <>
                        <Spinner className="mr-2 h-4 w-4" />
                        Predicting...
                      </>
                    ) : (
                      'Get Prediction'
                    )}
                  </Button>
                </div>
              </Card>

              {/* Results */}
              <div className="space-y-6">
                {manualResult ? (
                  <>
                    {/* Score Card */}
                    <Card className="p-6">
                      <div className="text-center mb-6">
                        <p className="text-sm text-muted-foreground mb-2">Health Score</p>
                        <div className="text-5xl font-bold text-primary mb-2">
                          {Math.round(manualResult.healthScore)}
                        </div>
                        <Badge
                          style={{
                            backgroundColor: getRiskColor(manualResult.riskLevel),
                            color: 'white',
                          }}
                        >
                          {manualResult.riskLevel.toUpperCase()}
                        </Badge>
                      </div>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Confidence:</span>
                          <span className="font-medium">{(manualResult.confidence * 100).toFixed(1)}%</span>
                        </div>
                      </div>
                    </Card>

                    {/* Disease Risks Chart */}
                    <Card className="p-6">
                      <h4 className="font-semibold text-foreground mb-4">Predicted Risks</h4>
                      <ResponsiveContainer width="100%" height={200}>
                        <BarChart data={manualResult.predictedDiseases}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                          <XAxis dataKey="name" angle={-45} textAnchor="end" height={80} fontSize={12} stroke="#6b7280" />
                          <YAxis stroke="#6b7280" />
                          <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb' }} />
                          <Bar dataKey="probability" fill="#0066cc" radius={[8, 8, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </Card>

                    {/* Feature Importance */}
                    <Card className="p-6">
                      <h4 className="font-semibold text-foreground mb-4">Feature Importance</h4>
                      <ResponsiveContainer width="100%" height={200}>
                        <RadarChart data={manualResult.featureImportance}>
                          <PolarGrid stroke="#e5e7eb" />
                          <PolarAngleAxis dataKey="feature" fontSize={12} stroke="#6b7280" />
                          <PolarRadiusAxis angle={90} domain={[0, 0.3]} stroke="#6b7280" />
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
                    <Card className="p-6 bg-blue-50 dark:bg-blue-950">
                      <h4 className="font-semibold text-foreground mb-3">Recommendations</h4>
                      <ul className="space-y-2 text-sm">
                        {manualResult.recommendations.slice(0, 3).map((rec: string, i: number) => (
                          <li key={i} className="flex gap-2">
                            <span className="text-primary">•</span>
                            <span className="text-foreground">{rec}</span>
                          </li>
                        ))}
                      </ul>
                    </Card>
                  </>
                ) : (
                  <Card className="p-12 text-center">
                    <p className="text-muted-foreground">
                      Enter health data and click "Get Prediction" to see results
                    </p>
                  </Card>
                )}
              </div>
            </div>
          </TabsContent>

          {/* Batch Upload Tab */}
          <TabsContent value="batch" className="space-y-6">
            <Card className="p-8">
              <div className="space-y-6">
                {/* Upload Area */}
                <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
                  <Upload className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
                  <h3 className="font-semibold text-foreground mb-2">
                    Upload CSV File
                  </h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    CSV should contain columns: age, weight, height, sleepHours, exerciseDuration, waterIntake, calorieIntake, junkFoodConsumption, stressLevel, smoking, alcoholConsumption
                  </p>
                  <label className="inline-block">
                    <input
                      type="file"
                      accept=".csv"
                      onChange={handleCSVUpload}
                      className="hidden"
                    />
                    <Button variant="outline" as="span" className="cursor-pointer">
                      Select CSV File
                    </Button>
                  </label>
                  {csvFile && (
                    <p className="mt-4 text-sm text-primary font-medium">
                      Selected: {csvFile.name}
                    </p>
                  )}
                </div>

                {/* Process Button */}
                {csvFile && (
                  <Button
                    onClick={processCSV}
                    disabled={isLoading}
                    size="lg"
                    className="w-full"
                  >
                    {isLoading ? (
                      <>
                        <Spinner className="mr-2 h-4 w-4" />
                        Processing...
                      </>
                    ) : (
                      'Process CSV'
                    )}
                  </Button>
                )}

                {/* Results Table */}
                {csvResults.length > 0 && (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-border">
                            <th className="text-left py-3 px-4 font-semibold text-foreground">ID</th>
                            <th className="text-left py-3 px-4 font-semibold text-foreground">Age</th>
                            <th className="text-left py-3 px-4 font-semibold text-foreground">Score</th>
                            <th className="text-left py-3 px-4 font-semibold text-foreground">Risk</th>
                          </tr>
                        </thead>
                        <tbody>
                          {csvResults.slice(0, 10).map((result) => (
                            <tr key={result.id} className="border-b border-border">
                              <td className="py-3 px-4">{result.id}</td>
                              <td className="py-3 px-4">{result.age}</td>
                              <td className="py-3 px-4 font-semibold text-primary">
                                {result.healthScore}
                              </td>
                              <td className="py-3 px-4">
                                <Badge
                                  style={{
                                    backgroundColor: getRiskColor(result.riskLevel),
                                    color: 'white',
                                  }}
                                >
                                  {result.riskLevel}
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="flex gap-4">
                      <Button
                        onClick={downloadCSVResults}
                        variant="outline"
                        className="flex-1"
                      >
                        <Download className="mr-2 h-4 w-4" />
                        Download Results
                      </Button>
                      <Button variant="outline" className="flex-1" onClick={() => setCsvResults([])}>
                        Clear Results
                      </Button>
                    </div>
                  </>
                )}
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
