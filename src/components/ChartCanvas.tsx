import Chart, { ChartConfiguration } from 'chart.js/auto';
import { useEffect, useRef } from 'react';

interface ChartCanvasProps {
  id: string;
  config: ChartConfiguration;
  heightClass?: string;
  onRegisterChart?: (id: string, title: string, chart: Chart | null) => void;
  title: string;
}

export function ChartCanvas({
  id,
  config,
  heightClass = 'h-72',
  onRegisterChart,
  title,
}: ChartCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartInstanceRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
      chartInstanceRef.current = null;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const instance = new Chart(ctx, config);
    chartInstanceRef.current = instance;
    onRegisterChart?.(id, title, instance);

    return () => {
      onRegisterChart?.(id, title, null);
      instance.destroy();
      chartInstanceRef.current = null;
    };
  }, [config, id, title, onRegisterChart]);

  return (
    <div className={`relative w-full ${heightClass}`}>
      <canvas ref={canvasRef} aria-label={title} />
    </div>
  );
}
