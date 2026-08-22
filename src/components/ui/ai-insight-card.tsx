import React from 'react';
import { cn } from '../../utils/cn';
import { Sparkles, ArrowRight, Lightbulb, Zap, TrendingUp, ShieldAlert } from 'lucide-react';
import { Button } from './button';
import { Badge } from './badge';

export interface AIInsightCardProps {
  title: string;
  insight: string;
  category?: 'revenue' | 'optimization' | 'fraud' | 'recommendation';
  actionLabel?: string;
  onAction?: () => void;
  confidenceScore?: number; // e.g. 98%
  timestamp?: string;
  className?: string;
}

export function AIInsightCard({
  title,
  insight,
  category = 'recommendation',
  actionLabel = 'Pelajari Analisis',
  onAction,
  confidenceScore = 96,
  timestamp = 'Baru saja dianalisis',
  className,
}: AIInsightCardProps) {
  const categoryIcons = {
    revenue: <TrendingUp className="w-4 h-4 text-emerald-500" />,
    optimization: <Zap className="w-4 h-4 text-indigo-500" />,
    fraud: <ShieldAlert className="w-4 h-4 text-rose-500" />,
    recommendation: <Sparkles className="w-4 h-4 text-amber-500" />,
  };

  const categoryLabels = {
    revenue: 'Peluang Pendapatan',
    optimization: 'Optimasi Provider',
    fraud: 'Peringatan Anomali',
    recommendation: 'Smart AI Insight',
  };

  return (
    <div
      className={cn(
        'relative rounded-2xl p-5 sm:p-6 overflow-hidden border transition-all duration-200',
        'bg-gradient-to-br from-indigo-50/50 via-white to-purple-50/40 dark:from-indigo-950/30 dark:via-slate-900 dark:to-purple-950/20',
        'border-indigo-200/80 dark:border-indigo-800/60 shadow-sm hover:shadow-md',
        className
      )}
    >
      {/* Background Accent Glow */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />

      <div className="relative z-10 flex flex-col justify-between h-full space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-indigo-100 dark:bg-indigo-900/60 text-indigo-600 dark:text-indigo-400">
              {categoryIcons[category]}
            </div>
            <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200 tracking-tight">
              {categoryLabels[category]}
            </span>
          </div>

          <Badge variant="ai" size="sm" dot>
            Akurasi {confidenceScore}%
          </Badge>
        </div>

        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            {title}
          </h4>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
            {insight}
          </p>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-indigo-100/80 dark:border-indigo-900/40 text-[11px] text-slate-400">
          <span>{timestamp}</span>
          {onAction && (
            <Button
              variant="link"
              size="xs"
              onClick={onAction}
              className="text-indigo-600 dark:text-indigo-400 font-semibold gap-1"
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
            >
              {actionLabel}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
