'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Card } from '@/components/ui/card';
import { healthEntrySchema, type HealthEntryForm } from '@/lib/schemas';
import { useHealthStore, type HealthEntry } from '@/lib/store/health-store';
import { usePredictionStore } from '@/lib/store/prediction-store';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import * as api from '@/lib/api';

interface DailyEntryFormProps {
  initialData?: Partial<HealthEntry>;
  onSuccess?: () => void;
}

export function DailyEntryForm({ initialData, onSuccess }: DailyEntryFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { addEntry } = useHealthStore();
  const { addPrediction } = usePredictionStore();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
    setValue,
  } = useForm<HealthEntryForm>({
    resolver: zodResolver(healthEntrySchema),
    defaultValues: {
      date: initialData?.date || new Date().toISOString().split('T')[0],
      age: initialData?.age || 30,
      weight: initialData?.weight || 70,
      height: initialData?.height || 175,
      sleepHours: initialData?.sleepHours || 8,
      exerciseDuration: initialData?.exerciseDuration || 30,
      waterIntake: initialData?.waterIntake || 6,
      calorieIntake: initialData?.calorieIntake || 2000,
      junkFoodConsumption: initialData?.junkFoodConsumption || 0,
      stressLevel: initialData?.stressLevel || 5,
      mood: initialData?.mood || 'neutral',
      smoking: initialData?.smoking || false,
      alcoholConsumption: initialData?.alcoholConsumption || 0,
    },
  });

  const sleepHours = watch('sleepHours');
  const exerciseDuration = watch('exerciseDuration');
  const waterIntake = watch('waterIntake');
  const stressLevel = watch('stressLevel');
  const calorieIntake = watch('calorieIntake');
  const junkFoodConsumption = watch('junkFoodConsumption');
  const smoking = watch('smoking');
  const alcoholConsumption = watch('alcoholConsumption');

  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (data: HealthEntryForm) => {
    setIsSubmitting(true);
    setError(null);
    try {
      const entry: HealthEntry = {
        id: initialData?.id || Math.random().toString(36).substr(2, 9),
        ...data,
      };

      // Call real ML backend
      const result = await api.predict({
        age: data.age,
        weight: data.weight,
        height: data.height,
        sleepHours: data.sleepHours,
        exerciseDuration: data.exerciseDuration,
        waterIntake: data.waterIntake,
        calorieIntake: data.calorieIntake,
        junkFoodConsumption: data.junkFoodConsumption,
        stressLevel: data.stressLevel,
        mood: data.mood,
        smoking: data.smoking,
        alcoholConsumption: data.alcoholConsumption,
      });

      // Add entry to store
      addEntry(entry);

      // Map API response → prediction store schema
      const prediction = {
        id: Math.random().toString(36).substr(2, 9),
        timestamp: new Date().toISOString(),
        healthScore: result.healthScore,
        riskLevel: result.riskLevel,
        predictedDiseases: result.predictedDiseases,
        recommendations: result.recommendations,
        confidence: result.confidence,
        featureImportance: result.featureImportance,
        trend: result.trend,
        activityLevel: result.activityLevel,
        sleepDisorder: result.sleepDisorder,
      };

      addPrediction(prediction);
      onSuccess?.();
      router.push(`/results/${prediction.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect to ML backend. Make sure the server is running on port 8000.');
    } finally {
      setIsSubmitting(false);
    }
  };


  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Basic Information */}
      <Card className="p-6 border border-border bg-white dark:bg-slate-950">
        <h3 className="text-lg font-semibold mb-4 text-foreground">Basic Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <Label htmlFor="date">Date</Label>
            <Input type="date" {...register('date')} id="date" />
            {errors.date && <p className="text-sm text-destructive mt-1">{errors.date.message}</p>}
          </div>
          <div>
            <Label htmlFor="age">Age (years)</Label>
            <Input type="number" {...register('age', { valueAsNumber: true })} id="age" />
            {errors.age && <p className="text-sm text-destructive mt-1">{errors.age.message}</p>}
          </div>
          <div>
            <Label htmlFor="weight">Weight (kg)</Label>
            <Input type="number" step="0.1" {...register('weight', { valueAsNumber: true })} id="weight" />
            {errors.weight && <p className="text-sm text-destructive mt-1">{errors.weight.message}</p>}
          </div>
          <div>
            <Label htmlFor="height">Height (cm)</Label>
            <Input type="number" {...register('height', { valueAsNumber: true })} id="height" />
            {errors.height && <p className="text-sm text-destructive mt-1">{errors.height.message}</p>}
          </div>
        </div>
      </Card>

      {/* Lifestyle */}
      <Card className="p-6 border border-border bg-white dark:bg-slate-950">
        <h3 className="text-lg font-semibold mb-4 text-foreground">Lifestyle</h3>
        
        <div className="space-y-6">
          {/* Sleep */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <Label>Sleep Hours: <span className="font-semibold text-primary">{sleepHours.toFixed(1)}</span></Label>
            </div>
            <Slider
              value={[sleepHours]}
              onValueChange={(value) => setValue('sleepHours', value[0])}
              min={0}
              max={24}
              step={0.5}
              className="w-full"
            />
          </div>

          {/* Exercise */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <Label>Exercise Duration (minutes): <span className="font-semibold text-primary">{exerciseDuration}</span></Label>
            </div>
            <Slider
              value={[exerciseDuration]}
              onValueChange={(value) => setValue('exerciseDuration', value[0])}
              min={0}
              max={480}
              step={15}
              className="w-full"
            />
          </div>

          {/* Water */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <Label>Water Intake (glasses): <span className="font-semibold text-primary">{waterIntake.toFixed(1)}</span></Label>
            </div>
            <Slider
              value={[waterIntake]}
              onValueChange={(value) => setValue('waterIntake', value[0])}
              min={0}
              max={20}
              step={0.5}
              className="w-full"
            />
          </div>
        </div>
      </Card>

      {/* Diet & Nutrition */}
      <Card className="p-6 border border-border bg-white dark:bg-slate-950">
        <h3 className="text-lg font-semibold mb-4 text-foreground">Diet & Nutrition</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="calories">Daily Calorie Intake</Label>
            <Input
              type="number"
              {...register('calorieIntake', { valueAsNumber: true })}
              id="calories"
            />
            {errors.calorieIntake && <p className="text-sm text-destructive mt-1">{errors.calorieIntake.message}</p>}
          </div>
          <div>
            <div className="flex justify-between items-center mb-2">
              <Label>Junk Food Days/Week: <span className="font-semibold text-primary">{junkFoodConsumption}</span></Label>
            </div>
            <Slider
              value={[junkFoodConsumption]}
              onValueChange={(value) => setValue('junkFoodConsumption', value[0])}
              min={0}
              max={7}
              step={1}
              className="w-full"
            />
          </div>
        </div>
      </Card>

      {/* Mental Health & Habits */}
      <Card className="p-6 border border-border bg-white dark:bg-slate-950">
        <h3 className="text-lg font-semibold mb-4 text-foreground">Mental Health & Habits</h3>
        
        <div className="space-y-6">
          {/* Stress */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <Label>Stress Level: <span className="font-semibold text-primary">{stressLevel}</span></Label>
            </div>
            <Slider
              value={[stressLevel]}
              onValueChange={(value) => setValue('stressLevel', value[0])}
              min={1}
              max={10}
              step={1}
              className="w-full"
            />
          </div>

          {/* Mood */}
          <div>
            <Label htmlFor="mood">Mood</Label>
            <select
              {...register('mood')}
              id="mood"
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
            >
              <option value="very-sad">Very Sad</option>
              <option value="sad">Sad</option>
              <option value="neutral">Neutral</option>
              <option value="happy">Happy</option>
              <option value="very-happy">Very Happy</option>
            </select>
          </div>

          {/* Smoking */}
          <div className="flex items-center justify-between">
            <Label htmlFor="smoking">Do you smoke?</Label>
            <Switch
              {...register('smoking')}
              id="smoking"
              checked={smoking}
              onCheckedChange={(checked) => setValue('smoking', checked)}
            />
          </div>

          {/* Alcohol */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <Label>Alcohol Consumption (units/week): <span className="font-semibold text-primary">{alcoholConsumption}</span></Label>
            </div>
            <Slider
              value={[alcoholConsumption]}
              onValueChange={(value) => setValue('alcoholConsumption', value[0])}
              min={0}
              max={50}
              step={1}
              className="w-full"
            />
          </div>
        </div>
      </Card>

      {/* Submit Button */}
      {error && (
        <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm border border-destructive/20">
          {error}
        </div>
      )}
      <div className="flex gap-4">
        <Button type="submit" size="lg" disabled={isSubmitting} className="flex-1">
          {isSubmitting ? 'Analyzing...' : 'Get Health Prediction'}
        </Button>
      </div>
    </form>
  );
}
