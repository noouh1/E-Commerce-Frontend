import { useEffect, useRef, useState } from 'react';

/* One line, lit word by word as it comes into view, once. Without script or
   under reduced motion the finished line is what the reader sees. */
export function StatementLine({ text }: { text: string }) {
  const words = text.split(' ');
  const [lit, setLit] = useState(0);
  const ref = useRef<HTMLParagraphElement | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setLit(words.length);
      return;
    }
    if (typeof IntersectionObserver === 'undefined') {
      setLit(words.length);
      return;
    }
    const box = element.getBoundingClientRect();
    if (box.top < window.innerHeight * 0.85) {
      setLit(words.length);
      return;
    }
    let timer: number | undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          let index = 0;
          timer = window.setInterval(() => {
            index += 1;
            setLit(index);
            if (index >= words.length && timer) window.clearInterval(timer);
          }, 90);
          observer.disconnect();
        }
      },
      { rootMargin: '0px 0px -15% 0px' },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      if (timer) window.clearInterval(timer);
    };
  }, [words.length]);

  return (
    <p ref={ref} aria-label={text}>
      {words.map((word, index) => (
        <span key={`${word}-${index}`} className={index < lit ? 'is-lit' : undefined} aria-hidden="true">
          {word}
          {index < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </p>
  );
}
