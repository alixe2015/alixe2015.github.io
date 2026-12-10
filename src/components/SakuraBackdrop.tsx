import React from 'react';

interface SakuraBackdropProps {
  themeMode: 'twilight' | 'daylight';
  petalsEnabled?: boolean;
}

interface PetalSpec {
  id: number;
  left: string;
  size: number;
  duration: string;
  delay: string;
  variant: 'a' | 'b';
  opacity: number;
}

const PETALS: PetalSpec[] = [
  { id: 1, left: '6%', size: 13, duration: '15s', delay: '-2s', variant: 'a', opacity: 0.75 },
  { id: 2, left: '14%', size: 10, duration: '19s', delay: '-8s', variant: 'b', opacity: 0.6 },
  { id: 3, left: '22%', size: 15, duration: '17s', delay: '-5s', variant: 'a', opacity: 0.72 },
  { id: 4, left: '34%', size: 11, duration: '21s', delay: '-12s', variant: 'b', opacity: 0.5 },
  { id: 5, left: '46%', size: 9, duration: '23s', delay: '-15s', variant: 'a', opacity: 0.45 },
  { id: 6, left: '58%', size: 12, duration: '18s', delay: '-4s', variant: 'b', opacity: 0.55 },
  { id: 7, left: '70%', size: 14, duration: '16s', delay: '-10s', variant: 'a', opacity: 0.68 },
  { id: 8, left: '80%', size: 11, duration: '20s', delay: '-6s', variant: 'b', opacity: 0.65 },
  { id: 9, left: '88%', size: 15, duration: '14.5s', delay: '-3s', variant: 'a', opacity: 0.78 },
  { id: 10, left: '94%', size: 10, duration: '18.5s', delay: '-11s', variant: 'b', opacity: 0.62 },
  { id: 11, left: '10%', size: 12, duration: '22s', delay: '-16s', variant: 'b', opacity: 0.52 },
  { id: 12, left: '91%', size: 13, duration: '17.5s', delay: '-14s', variant: 'a', opacity: 0.7 },
];

export const SakuraBackdrop: React.FC<SakuraBackdropProps> = ({
  themeMode,
  petalsEnabled = true,
}) => {
  const isTwilight = themeMode === 'twilight';

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
    >
      {/* Layer 1: Luminous Cherry Blossom Art Photography Backdrop */}
      <div className="absolute inset-0">
        <img
          src={
            isTwilight
              ? '/src/assets/images/night_sakura_bloom_twilight_1796789478274.jpg'
              : '/src/assets/images/daylight_sakura_warm_breeze_1796789479432.jpg'
          }
          alt=""
          referrerPolicy="no-referrer"
          className={`w-full h-full object-cover object-top transition-opacity duration-700 ${
            isTwilight ? 'opacity-50' : 'opacity-40'
          }`}
        />
      </div>

      {/* Layer 2: Soft Atmospheric Contrast Scrim (keeps card & typography ultra legible) */}
      {isTwilight ? (
        <>
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 80% 55% at 50% 25%, rgba(244, 186, 206, 0.14) 0%, rgba(28, 23, 40, 0.62) 55%, rgba(18, 16, 26, 0.90) 100%)',
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#171424]/45 via-[#151320]/62 to-[#12101a]/92" />
          {/* Warm Moonlit Sakura Halo behind center stage */}
          <div
            className="absolute top-[12%] left-1/2 -translate-x-1/2 w-[780px] h-[440px] rounded-full blur-[120px] opacity-40"
            style={{
              background:
                'radial-gradient(circle, rgba(247, 198, 212, 0.28) 0%, rgba(230, 195, 130, 0.14) 45%, transparent 75%)',
            }}
          />
        </>
      ) : (
        <>
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 85% 60% at 50% 22%, rgba(255, 248, 242, 0.55) 0%, rgba(250, 245, 236, 0.80) 60%, rgba(247, 241, 231, 0.94) 100%)',
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#faf6ef]/40 via-[#faf6ef]/68 to-[#f7f2e8]/92" />
        </>
      )}

      {/* Layer 3: Gentle Wind-Borne Drifting Sakura Petals */}
      {petalsEnabled && (
        <div className="absolute inset-0 overflow-hidden">
          {PETALS.map((petal) => (
            <div
              key={petal.id}
              style={{
                left: petal.left,
                top: '-30px',
                animationDuration: petal.duration,
                animationDelay: petal.delay,
              }}
              className={`absolute ${
                petal.variant === 'a' ? 'animate-sakura-a' : 'animate-sakura-b'
              }`}
            >
              <svg
                width={petal.size}
                height={petal.size * 1.25}
                viewBox="0 0 20 26"
                fill="none"
                style={{ opacity: petal.opacity }}
              >
                <path
                  d="M10 1C14.5 5.2 18.5 11.2 17.8 17.5C17.2 22.2 13.8 25 10 25C6.2 25 2.8 22.2 2.2 17.5C1.5 11.2 5.5 5.2 10 1Z"
                  fill={isTwilight ? '#FAD3DF' : '#EDAEC1'}
                />
                <path
                  d="M10 2C11.8 6 12.2 12 10 21"
                  stroke={isTwilight ? '#FFEAF0' : '#F8DCE5'}
                  strokeWidth="0.9"
                  strokeOpacity="0.65"
                />
              </svg>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
