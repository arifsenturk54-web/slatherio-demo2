// small canvas preview of a skin
import { useEffect, useRef } from 'react';

export default function SnakePreview({ color = '#39ff8a', color2 = '#1f9d6b', size = 64 }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext('2d');
    let t = 0, raf;
    const draw = () => {
      ctx.clearRect(0, 0, size, size);
      const cx = size / 2, cy = size / 2;
      for (let i = 10; i >= 0; i--) {
        const a = t - i * 0.4;
        const x = cx + Math.cos(a) * (8 + i * 0.6);
        const y = cy + Math.sin(a) * (8 + i * 0.6);
        ctx.beginPath();
        ctx.fillStyle = i % 2 === 0 ? color : color2;
        ctx.arc(x, y, 6 - i * 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      t += 0.05;
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [color, color2, size]);
  return <canvas ref={ref} width={size} height={size} />;
}
