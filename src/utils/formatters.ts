export function validateTickerInput(
  input: string
): { ok: true; ticker: string } | { ok: false; error: string } {
  const cleaned = input.trim().toUpperCase();
  if (!cleaned) {
    return { ok: false, error: 'Enter a stock ticker symbol to begin research.' };
  }
  if (!/^[A-Z0-9.\-^=]{1,12}$/.test(cleaned)) {
    return {
      ok: false,
      error:
        'Ticker symbols must be 1–12 characters using letters, numbers, or . - ^ =',
    };
  }
  return { ok: true, ticker: cleaned };
}

export function formatCurrency(value: number | null, currency = 'USD'): string {
  if (value === null || Number.isNaN(value)) {
    return '—';
  }
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

export interface FormattedMovement {
  direction: 'up' | 'down' | 'flat';
  directionLabel: 'Up' | 'Down' | 'Unchanged';
  changeText: string;
  percentText: string;
}

export function formatPriceMovement(
  change: number,
  changePercent: number,
  currency = 'USD'
): FormattedMovement {
  const absChange = Math.abs(change);
  const absPercent = Math.abs(changePercent);

  if (absChange < 0.0001 && absPercent < 0.0001) {
    return {
      direction: 'flat',
      directionLabel: 'Unchanged',
      changeText: formatCurrency(0, currency),
      percentText: '0.00%',
    };
  }

  const isUp = change > 0;
  const sign = isUp ? '+' : '-';
  const formattedAbs = formatCurrency(absChange, currency);

  return {
    direction: isUp ? 'up' : 'down',
    directionLabel: isUp ? 'Up' : 'Down',
    changeText: `${sign}${formattedAbs}`,
    percentText: `${sign}${absPercent.toFixed(2)}%`,
  };
}

export function formatVolume(volume: number | null): string {
  if (volume === null || Number.isNaN(volume) || volume <= 0) {
    return '—';
  }
  if (volume >= 1_000_000_000) {
    return `${(volume / 1_000_000_000).toFixed(2)}B`;
  }
  if (volume >= 1_000_000) {
    return `${(volume / 1_000_000).toFixed(2)}M`;
  }
  if (volume >= 1_000) {
    return `${(volume / 1_000).toFixed(1)}K`;
  }
  return volume.toLocaleString('en-US');
}
