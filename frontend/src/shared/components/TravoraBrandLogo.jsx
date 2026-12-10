/**
 * شعار Travora الرسمي بصيغة SVG شفافة
 * (الجبل الأزرق الفيروزي + القمة الثلجية + الموجة الانسيابية + الطائرة + Travora + More Than a Destination)
 */
export function TravoraBrandLogo({ compact = false }) {
  return (
    <div dir="ltr" className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 110 82"
        className={compact ? 'h-9 w-auto' : 'h-11 w-auto sm:h-12'}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="trvMountMain" x1="12" y1="8" x2="72" y2="62" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#00C4FF" />
            <stop offset="100%" stopColor="#007BFF" />
          </linearGradient>
          <linearGradient id="trvMountSub" x1="58" y1="30" x2="96" y2="62" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0095FF" />
            <stop offset="100%" stopColor="#00B4FF" />
          </linearGradient>
          <linearGradient id="trvWave" x1="8" y1="54" x2="96" y2="74" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#00D2FF" />
            <stop offset="55%" stopColor="#0080FF" />
            <stop offset="100%" stopColor="#0052CC" />
          </linearGradient>
        </defs>

        <path
          d="M11 54 L36 14 C39 9 45 9 48 14 L74 56 C61 52 49 44 35 44 C25 44 17 48 11 54 Z"
          fill="url(#trvMountMain)"
        />
        <path d="M42 22 L32 37 L38 34 L42 38 L46 34 L52 37 Z" fill="#FFFFFF" />
        <path
          d="M59 42 C63 34 71 33 76 39 L91 58 C84 62 76 62 69 57 L59 42 Z"
          fill="url(#trvMountSub)"
        />
        <path
          d="M9 65 C18 52 35 51 50 58 C65 65 78 69 93 61 C83 78 62 79 45 71 C31 64 20 66 13 73 C10 75 7 69 9 65 Z"
          fill="url(#trvWave)"
        />
        <path
          d="M89 10 C91 8 94 11 92 13 L84 21 L88 32 L84 34 L78 25 L72 28 L73 33 L70 35 L67 29 L61 26 L63 23 L68 24 L71 18 L62 12 L64 8 L75 12 L89 10 Z"
          fill="#0072E5"
        />
      </svg>

      <div className="flex flex-col leading-none text-left">
        <span
          className={`font-black tracking-tight text-[#072B61] ${
            compact ? 'text-[22px]' : 'text-[26px] sm:text-[29px]'
          }`}
        >
          Travora
        </span>
        <span
          className={`mt-0.5 font-semibold tracking-[0.02em] text-[#173D73] ${
            compact ? 'text-[9px]' : 'text-[10.5px]'
          }`}
        >
          More Than a Destination
        </span>
      </div>
    </div>
  );
}
