export type ScoreBand = 'Trusted' | 'Reliable' | 'Monitored' | 'Untrusted';

export interface ScoreDetails {
  score: number;
  label: ScoreBand;
  badge: string;
  color: string;
  bgScore: string;
  twText: string;
  twBg: string;
  twBorder: string;
}

export function getScoreDetails(score: number | undefined | null): ScoreDetails {
  if (score === undefined || score === null || isNaN(score)) {
    return {
      score: 0,
      label: 'Untrusted',
      badge: 'No Data',
      color: '#6b7280',
      bgScore: 'bg-gray-800 text-gray-400',
      twText: 'text-gray-400',
      twBg: 'bg-gray-400',
      twBorder: 'border-gray-800',
    };
  }

  if (score >= 900) {
    return {
      score,
      label: 'Trusted',
      badge: '✦ Karma Verified',
      color: '#4ade80', // green-400
      bgScore: 'bg-green-950 text-green-400',
      twText: 'text-green-400',
      twBg: 'bg-green-400',
      twBorder: 'border-green-500/30',
    };
  }
  if (score >= 750) {
    return {
      score,
      label: 'Reliable',
      badge: 'Karma Certified',
      color: '#60a5fa', // blue-400
      bgScore: 'bg-blue-950 text-blue-400',
      twText: 'text-blue-400',
      twBg: 'bg-blue-400',
      twBorder: 'border-blue-500/30',
    };
  }
  if (score >= 600) {
    return {
      score,
      label: 'Monitored',
      badge: 'Under Review',
      color: '#fbbf24', // amber-400
      bgScore: 'bg-amber-950 text-amber-400',
      twText: 'text-amber-400',
      twBg: 'bg-amber-400',
      twBorder: 'border-amber-500/30',
    };
  }
  
  return {
    score,
    label: 'Untrusted',
    badge: 'High Risk',
    color: '#f87171', // red-400
    bgScore: 'bg-red-950 text-red-400',
    twText: 'text-red-400',
    twBg: 'bg-red-400',
    twBorder: 'border-red-500/30',
  };
}
