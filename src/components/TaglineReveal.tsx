import { useEffect, useRef, useState } from 'react';

/* The words light up in reading order as the line enters the viewport, once.
   Reduced motion shows the finished line straight away. */
export function TaglineReveal({ text }: { text: string }) {
  const words = text.split(' ');
  const [lit, setLit] = useState(0);
  const container = useRef<HTMLParagraphElement | null>(null);

  useEffect(() => {
    const element = container.current;
    if (!element) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setLit(words.length);
      return;
    }

    let timer: number | undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.disconnect();
          let index = 0;
          timer = window.setInterval(() => {
            index += 1;
            setLit(index);
            if (index >= words.length && timer) window.clearInterval(timer);
          }, 55);
        }
      },
      { threshold: 0.35 },
    );

    observer.observe(element);
    return () => {
      observer.disconnect();
      if (timer) window.clearInterval(timer);
    };
  }, [words.length]);

  return (
    <p ref={container} aria-label={text}>
      {words.map((word, index) => (
        <span key={`${word}-${index}`} className={index < lit ? 'word is-lit' : 'word'} aria-hidden="true">
          {word}
          {index < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </p>
  );
}
