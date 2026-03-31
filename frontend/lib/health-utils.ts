import type { HealthEntry } from './store/health-store';

/**
 * Calculate BMI (Body Mass Index)
 * Weight in kg, Height in cm
 */
export function calculateBMI(weight: number, height: number): number {
  const heightInMeters = height / 100;
  return weight / (heightInMeters * heightInMeters);
}

/**
 * Get BMI category
 */
export function getBMICategory(bmi: number): string {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
}

/**
 * Calculate a simple health score based on lifestyle factors (0-100)
 * This is a simplified version - replace with actual ML model results
 */
export function calculateHealthScore(entry: HealthEntry): number {
  let score = 100;

  // Sleep score (target: 7-9 hours)
  if (entry.sleepHours < 5 || entry.sleepHours > 10) {
    score -= 15;
  } else if (entry.sleepHours < 7 || entry.sleepHours > 9) {
    score -= 8;
  }

  // Exercise score (target: 30+ minutes daily)
  if (entry.exerciseDuration < 30) {
    score -= 20;
  } else if (entry.exerciseDuration > 120) {
    score -= 5; // Overexercise can also be harmful
  }

  // Water intake score (target: 6-8 glasses = 1.5-2 liters)
  if (entry.waterIntake < 4) {
    score -= 15;
  } else if (entry.waterIntake < 6) {
    score -= 8;
  }

  // Calorie intake score
  const bmi = calculateBMI(entry.weight, entry.height);
  if (bmi < 18.5 || bmi > 30) {
    score -= 15;
  }

  // Junk food consumption
  score -= entry.junkFoodConsumption * 2;

  // Stress level
  score -= (entry.stressLevel - 1) * 2;

  // Smoking penalty
  if (entry.smoking) {
    score -= 25;
  }

  // Alcohol consumption
  if (entry.alcoholConsumption > 14 && entry.alcoholConsumption <= 21) {
    score -= 10;
  } else if (entry.alcoholConsumption > 21) {
    score -= 20;
  }

  return Math.max(0, Math.min(100, score));
}

/**
 * Get risk level based on health score
 */
export function getRiskLevel(healthScore: number): 'low' | 'medium' | 'high' {
  if (healthScore >= 70) return 'low';
  if (healthScore >= 50) return 'medium';
  return 'high';
}

/**
 * Get risk color
 */
export function getRiskColor(riskLevel: 'low' | 'medium' | 'high'): string {
  switch (riskLevel) {
    case 'low':
      return 'var(--success)'; // Green
    case 'medium':
      return 'var(--warning)'; // Yellow
    case 'high':
      return 'var(--destructive)'; // Red
  }
}

/**
 * Generate recommendations based on health data
 */
export function generateRecommendations(entry: HealthEntry, healthScore: number): string[] {
  const recommendations: string[] = [];

  if (entry.sleepHours < 7) {
    recommendations.push('Increase your sleep duration. Aim for 7-9 hours per night.');
  }

  if (entry.exerciseDuration < 30) {
    recommendations.push('Increase physical activity. Aim for at least 30 minutes of exercise daily.');
  }

  if (entry.waterIntake < 6) {
    recommendations.push('Drink more water. Aim for 6-8 glasses per day.');
  }

  if (entry.stressLevel > 7) {
    recommendations.push('Consider stress management techniques like meditation or yoga.');
  }

  if (entry.smoking) {
    recommendations.push('Consider quitting smoking. Consult with a healthcare professional.');
  }

  if (entry.alcoholConsumption > 14) {
    recommendations.push('Reduce alcohol consumption. Follow recommended guidelines.');
  }

  if (entry.junkFoodConsumption > 3) {
    recommendations.push('Reduce junk food intake. Focus on balanced, nutritious meals.');
  }

  const bmi = calculateBMI(entry.weight, entry.height);
  if (bmi < 18.5 || bmi > 25) {
    recommendations.push('Maintain a healthy weight. Consult with a nutritionist if needed.');
  }

  if (recommendations.length === 0) {
    recommendations.push('Great job! Keep maintaining your healthy lifestyle.');
  }

  return recommendations;
}

/**
 * Format date for display
 */
export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Get time ago string
 */
export function getTimeAgo(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 4) return `${weeks}w ago`;
  const months = Math.floor(days / 30);
  return `${months}mo ago`;
}
