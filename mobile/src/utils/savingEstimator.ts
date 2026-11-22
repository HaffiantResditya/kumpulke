/**
 * Calculate progress percentage, remaining balance, and saving recommendations
 */
export interface SavingCalculation {
  percentage: number;
  remainingAmount: number;
  isOverdue: boolean;
  daysRemaining: number | null;
  dailyRecommendation: number | null;
  monthlyRecommendation: number | null;
}

export function calculateSavingEstimate(
  targetAmount: number,
  currentAmount: number,
  targetDate: string | null,
  status: string
): SavingCalculation {
  const safeTarget = Math.max(1, targetAmount);
  const rawPercentage = (currentAmount / safeTarget) * 100;
  const percentage = Math.min(100, Math.max(0, Math.round(rawPercentage * 10) / 10));
  const remainingAmount = Math.max(0, safeTarget - currentAmount);

  let isOverdue = false;
  let daysRemaining: number | null = null;
  let dailyRecommendation: number | null = null;
  let monthlyRecommendation: number | null = null;

  if (targetDate && status === 'active' && remainingAmount > 0) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const deadline = new Date(targetDate);
    deadline.setHours(0, 0, 0, 0);

    const diffTime = deadline.getTime() - today.getTime();
    daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (daysRemaining < 0) {
      isOverdue = true;
    } else if (daysRemaining > 0) {
      dailyRecommendation = Math.ceil(remainingAmount / daysRemaining);
      const months = Math.max(1, daysRemaining / 30);
      monthlyRecommendation = Math.ceil(remainingAmount / months);
    }
  }

  return {
    percentage,
    remainingAmount,
    isOverdue,
    daysRemaining,
    dailyRecommendation,
    monthlyRecommendation,
  };
}

