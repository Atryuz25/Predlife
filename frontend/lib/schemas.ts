import { z } from 'zod';

export const healthEntrySchema = z.object({
  id: z.string().optional(),
  date: z.string(),
  age: z.number().min(0).max(150),
  weight: z.number().min(20).max(300),
  height: z.number().min(100).max(250),
  sleepHours: z.number().min(0).max(24),
  exerciseDuration: z.number().min(0).max(480),
  waterIntake: z.number().min(0).max(20),
  calorieIntake: z.number().min(0).max(10000),
  junkFoodConsumption: z.number().min(0).max(7),
  stressLevel: z.number().min(1).max(10),
  mood: z.string(),
  smoking: z.boolean(),
  alcoholConsumption: z.number().min(0).max(50),
});

export type HealthEntryForm = z.infer<typeof healthEntrySchema>;

export const csvUploadSchema = z.object({
  file: z.instanceof(File).refine((file) => file.type === 'text/csv', {
    message: 'Please upload a CSV file',
  }),
});

export type CSVUpload = z.infer<typeof csvUploadSchema>;
