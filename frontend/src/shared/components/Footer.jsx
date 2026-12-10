import { useState } from "react";
import { Link } from "react-router-dom";
import heroImage from "../../assets/footer/travora-footer-hero.webp";

/* =========================================================
   BASE SVG ICON
========================================================= */

function Icon({ children, size = 20, viewBox = "0 0 24 24", className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox={viewBox}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

/* =========================================================
   CLEAN UI ICONS
========================================================= */

function LinkIcon() {
  return (
    <Icon size={19}>
      <path
        d="M9.5 14.5L14.5 9.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M8.5 16.5L7 18a3.5 3.5 0 01-5-5l1.5-1.5a3.5 3.5 0 015 0"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M15.5 7.5L17 6a3.5 3.5 0 015 5l-1.5 1.5a3.5 3.5 0 01-5 0"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </Icon>
  );
}

function SettingsIcon() {
  return (
    <Icon size={19}>
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.9" />
      <path
        d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09a1.65 1.65 0 001.51-1 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33h.01a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82v.01a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Icon>
  );
}

function HeadsetIcon() {
  return (
    <Icon size={19}>
      <path
        d="M4 13v-1a8 8 0 0116 0v1"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <rect x="3" y="12.5" width="3.5" height="6.5" rx="1.75" fill="currentColor" />
      <rect x="17.5" y="12.5" width="3.5" height="6.5" rx="1.75" fill="currentColor" />
      <path
        d="M19 19a2.5 2.5 0 01-2.5 2.5H13.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </Icon>
  );
}

function MailIcon({ size = 17 }) {
  return (
    <Icon size={size}>
      <rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M4 7l8 5.8L20 7"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Icon>
  );
}

function PhoneIcon() {
  return (
    <Icon size={17}>
      <path
        d="M6.6 3.8l2.1 3.7-2 1.7a12.3 12.3 0 006.1 6.1l1.7-2 3.7 2.1c.4.2.6.7.5 1.1l-.5 2.7a2 2 0 01-2 1.6C9.1 20.8 3.2 14.9 3.2 7.8a2 2 0 011.6-2l2.7-.5c.4-.1.9.1 1.1.5z"
        fill="currentColor"
      />
    </Icon>
  );
}

function PinIcon() {
  return (
    <Icon size={17}>
      <path
        d="M12 21s6-5.6 6-10.8a6 6 0 10-12 0C6 15.4 12 21 12 21z"
        fill="currentColor"
      />
      <circle cx="12" cy="10.2" r="2.2" fill="white" />
    </Icon>
  );
}

function PaperPlaneIcon() {
  return (
    <Icon size={26}>
      <path
        d="M21.4 3.6L2.9 10.7c-1.1.42-1.08 1.07-.18 1.36l4.65 1.48 1.8 5.56c.22.58.12.82.72.82.46 0 .68-.22.94-.47l2.26-2.2 4.68 3.45c.86.48 1.48.23 1.7-.8L22.8 5.2c.32-1.26-.46-1.84-1.4-1.6z"
        fill="currentColor"
      />
    </Icon>
  );
}

function ChevronLeftIcon() {
  return (
    <Icon size={15}>
      <path
        d="M14.5 6l-6 6 6 6"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Icon>
  );
}

function SparkleIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path
        d="M14 1.5C14.7 8.9 19.1 13.3 26.5 14C19.1 14.7 14.7 19.1 14 26.5C13.3 19.1 8.9 14.7 1.5 14C8.9 13.3 13.3 8.9 14 1.5Z"
        fill="currentColor"
      />
    </svg>
  );
}

/* =========================================================
   SOCIAL SVG ICONS
========================================================= */

function InstagramIcon() {
  return (
    <Icon size={19}>
      <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="1.9" />
      <circle cx="12" cy="12" r="3.9" stroke="currentColor" strokeWidth="1.9" />
      <circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" />
    </Icon>
  );
}

function XIcon() {
  return (
    <Icon size={16}>
      <path
        d="M4.5 4h3.2l4.5 6.2L17.4 4H19.6l-6.3 7.3L20 20h-3.2l-4.9-6.8L6.2 20H4l6.8-7.9L4.5 4z"
        fill="currentColor"
      />
    </Icon>
  );
}

function FacebookIcon() {
  return (
    <Icon size={18}>
      <path
        d="M13.5 21v-8.1h2.7l.4-3.1h-3.1V7.8c0-.9.26-1.5 1.55-1.5h1.65V3.5a22 22 0 00-2.4-.12c-2.38 0-4 1.45-4 4.12v2.3H7.6v3.1h2.7V21h3.2z"
        fill="currentColor"
      />
    </Icon>
  );
}

function YouTubeIcon() {
  return (
    <Icon size={19}>
      <rect x="2.2" y="5.2" width="19.6" height="13.6" rx="4.5" fill="currentColor" />
      <path d="M10.2 9.2l5.6 2.8-5.6 2.8V9.2z" fill="white" />
    </Icon>
  );
}

/* =========================================================
   TRAVORA LOGO — MATCHING BRAND DESIGN
========================================================= */

function TravoraLogo() {
  return (
    <div dir="ltr" className="inline-flex items-center gap-3 select-none" aria-label="Travora">
      <svg
        width="64"
        height="52"
        viewBox="0 0 112 86"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="ftrMountGrad" x1="12" y1="8" x2="78" y2="66" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#14D8E0" />
            <stop offset="55%" stopColor="#08A8F0" />
            <stop offset="100%" stopColor="#0A6CE6" />
          </linearGradient>
          <linearGradient id="ftrSubMountGrad" x1="56" y1="26" x2="96" y2="62" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#12C4EC" />
            <stop offset="100%" stopColor="#0B82E8" />
          </linearGradient>
          <linearGradient id="ftrWaveGrad" x1="6" y1="54" x2="100" y2="78" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#17D4E6" />
            <stop offset="50%" stopColor="#0B8FF0" />
            <stop offset="100%" stopColor="#0A59D6" />
          </linearGradient>
        </defs>

        {/* Main rounded mountain */}
        <path
          d="M10 56L37 14C40 9.5 46.5 9.5 49.5 14L75 56C62 51.5 50 45 36.5 45C26 45 17 49 10 56Z"
          fill="url(#ftrMountGrad)"
        />
        {/* Crisp snow peak accent */}
        <path
          d="M43.2 21.5L34.2 35.5L39.6 32.8L43.2 36.5L46.8 32.8L52.2 35.5L43.2 21.5Z"
          fill="#FFFFFF"
          fillOpacity="0.95"
        />
        {/* Secondary right peak */}
        <path
          d="M59 41.5C63 34 71.5 33.5 76.5 39.5L92 58C85 62 76.5 62 69 57L59 41.5Z"
          fill="url(#ftrSubMountGrad)"
        />
        {/* Flowing ocean wave swoosh */}
        <path
          d="M7 66.5C17 53 35.5 51.5 51 59C66 66 80 70 96 60.5C85.5 78.5 63.5 80.5 46 72C31.5 65 20 67 12.5 74C9 76.5 5 70.5 7 66.5Z"
          fill="url(#ftrWaveGrad)"
        />
        {/* Sleek diagonal jet plane */}
        <path
          d="M93.5 10.5C95.2 9.2 97.6 11.4 96.1 13.2L88.5 21.2L91.8 31.8L88.3 33.6L82.5 24.8L76.6 27.6L77.4 32.3L74.5 33.8L71.7 28.4L66.3 25.5L68 22.8L72.6 23.6L75.4 17.8L66.8 12.2L68.8 8.8L79.4 12.2L93.5 10.5Z"
          fill="#0E7AE8"
        />
      </svg>

      <div className="text-left leading-none">
        <div className="text-[32px] font-black tracking-[-1.2px] text-[#0D2E60]">
          Travora
        </div>
        <div className="mt-1 text-[10px] font-semibold tracking-[0.25px] text-[#45638D]">
          More Than a Destination
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   TOPOGRAPHIC CONTOUR LINES — SUBTLE & ORGANIC
========================================================= */

function TopographicPattern({ className = "" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 480 420"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <g stroke="#B8D8F3" strokeWidth="1.05" strokeLinecap="round" opacity="0.52">
        <path d="M-40 42C24 68 78 26 128 38C184 51 206 108 266 104C320 100 356 44 432 58" />
        <path d="M-46 68C22 96 82 52 134 64C194 78 214 134 274 128C330 122 368 68 446 82" />
        <path d="M-52 96C20 124 88 80 140 92C202 106 224 162 286 154C344 146 380 94 456 108" />
        <path d="M-56 126C18 154 92 108 148 122C210 136 232 192 296 182C354 172 392 122 466 138" />
        <path d="M-48 162C24 188 94 146 154 160C214 174 238 226 302 216C358 206 398 162 470 176" />
        <path d="M18 228C68 202 122 204 164 230C206 256 248 276 306 262C358 250 392 222 444 238" />
        <path d="M2 258C56 228 118 232 162 260C208 288 254 306 314 290C366 276 404 252 456 268" />
        <path d="M-12 290C48 256 116 260 162 290C212 322 260 338 324 320C376 304 416 284 468 300" />
      </g>
    </svg>
  );
}

/* =========================================================
   BOTANICAL PALM FRONDS — SOFT WATERCOLOR SILHOUETTES
========================================================= */

function PalmLeaves({ className = "", flip = false }) {
  return (
    <svg
      viewBox="0 0 360 340"
      className={className}
      style={{ transform: flip ? "scaleX(-1)" : undefined }}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Back soft frond */}
      <g fill="#B3D1EA" opacity="0.42">
        <path d="M-10 340C32 248 84 168 166 94C168 92 171 95 168 98C90 172 40 252 -2 340H-10Z" />
        <path d="M148 112C118 98 84 96 42 106C82 106 114 111 142 122Z" />
        <path d="M126 134C92 124 54 126 12 142C54 138 90 139 119 146Z" />
        <path d="M104 160C68 154 32 160 -6 180C34 172 68 171 97 174Z" />
        <path d="M84 188C48 186 14 196 -16 218C18 206 50 202 78 202Z" />
        <path d="M154 106C178 78 206 54 242 36C212 62 186 86 164 114Z" />
        <path d="M136 126C170 104 206 90 250 82C210 100 176 115 145 136Z" />
        <path d="M116 150C156 134 196 126 244 128C198 140 160 148 124 162Z" />
        <path d="M96 178C138 168 180 168 226 178C180 182 142 184 104 192Z" />
        <path d="M76 208C118 206 158 212 200 230C156 226 120 222 84 222Z" />
      </g>

      {/* Main upright left frond */}
      <g fill="#90B8DC" opacity="0.58">
        <path d="M22 346C42 252 68 172 118 82C120 79 124 81 122 85C76 174 52 254 34 346H22Z" />
        {/* Left leaflets */}
        <path d="M112 96C84 72 52 56 14 48C50 66 78 82 104 106Z" />
        <path d="M100 118C68 98 34 86 -6 84C32 98 64 110 92 128Z" />
        <path d="M88 142C54 126 18 120 -20 124C18 134 52 142 82 154Z" />
        <path d="M77 168C42 158 6 156 -28 166C8 170 42 174 71 180Z" />
        <path d="M67 196C32 190 -2 194 -32 210C4 208 34 206 62 208Z" />
        <path d="M58 224C26 224 -4 232 -30 250C4 244 32 238 54 236Z" />
        {/* Right leaflets */}
        <path d="M115 92C136 62 162 36 196 18C168 46 144 72 122 102Z" />
        <path d="M104 114C136 90 172 74 214 66C176 86 142 102 112 124Z" />
        <path d="M93 138C130 120 168 110 214 110C170 124 134 134 100 150Z" />
        <path d="M82 164C122 152 162 148 208 156C164 164 126 168 90 176Z" />
        <path d="M72 192C112 186 152 188 194 204C152 204 116 202 80 204Z" />
        <path d="M63 220C102 220 138 228 176 248C136 242 102 236 70 232Z" />
      </g>

      {/* Low sweeping foreground frond */}
      <g fill="#7FAAD2" opacity="0.48">
        <path d="M-4 344C62 292 138 258 236 244C240 244 240 248 236 249C140 266 68 300 8 348H-4Z" />
        <path d="M214 248C194 222 168 200 134 184C162 208 184 228 202 252Z" />
        <path d="M182 254C160 228 132 208 94 196C126 218 150 238 170 258Z" />
        <path d="M148 264C126 240 96 224 58 216C92 234 118 250 138 268Z" />
        <path d="M116 278C92 258 64 246 28 244C60 258 86 270 106 284Z" />
        <path d="M210 252C236 266 264 282 292 308C258 292 230 276 200 256Z" />
        <path d="M178 260C208 278 236 300 264 332C228 310 198 288 168 264Z" />
        <path d="M144 270C174 292 200 318 222 348C190 324 162 298 134 276Z" />
      </g>
    </svg>
  );
}

/* =========================================================
   AIRPLANE & SOFT CONTRAIL — MATCHING HERO BANNER
========================================================= */

function AirplaneDecoration() {
  return (
    <svg
      viewBox="0 0 360 140"
      className="h-full w-full"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="contrailGrad" x1="20" y1="128" x2="292" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.92" />
        </linearGradient>
      </defs>

      {/* Soft curved vapor contrail */}
      <path
        d="M16 128C108 112 198 76 288 30"
        stroke="url(#contrailGrad)"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <path
        d="M36 132C122 115 204 80 286 33"
        stroke="url(#contrailGrad)"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.55"
      />

      {/* Sleek commercial airliner silhouette */}
      <g transform="translate(296 18) rotate(-26)">
        <path
          d="M28 11.5C30.4 11.5 32 12.6 32 13.5C32 14.4 30.4 15.5 28 15.5H18.8L11.6 26.8L8.4 26.8L12.4 15.5H5.8L2.6 19.6H0.4L2.2 13.5L0.4 7.4H2.6L5.8 11.5H12.4L8.4 0.2L11.6 0.2L18.8 11.5H28Z"
          fill="#4A89C8"
        />
      </g>
    </svg>
  );
}

/* =========================================================
   MINIMALIST MOUNTAIN & PALM ILLUSTRATION — NEWSLETTER
========================================================= */

function MountainSketch() {
  return (
    <svg
      viewBox="0 0 210 74"
      className="h-[64px] w-[195px]"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Gentle horizon waves */}
      <path
        d="M6 62C38 56 68 58 102 62C136 66 168 62 204 56"
        stroke="#A4C1DC"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        d="M28 68C64 64 96 66 132 69C158 71 180 68 198 65"
        stroke="#BDD5EA"
        strokeWidth="1"
        strokeLinecap="round"
      />

      {/* Smooth organic dual mountain peaks */}
      <path
        d="M18 59C32 45 48 25 60 15C63 12.5 66.5 12.5 69.5 15.5C82 28 98 46 116 59"
        stroke="#8FB1D2"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Mountain inner ridge detail */}
      <path
        d="M64.5 14C62 25 66 36 74 47"
        stroke="#ADC8E1"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <path
        d="M52 24C58 26 62 23 66 25C70 27 74 24 78 26"
        stroke="#B6D0E7"
        strokeWidth="0.95"
        strokeLinecap="round"
      />

      {/* Secondary soft peak */}
      <path
        d="M90 50C100 38 110 28 118 24C121 22.5 124 23 126.5 25.5C136 35 146 47 156 59"
        stroke="#9AB9D7"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M121 24C120 33 123 41 129 49"
        stroke="#BDD5EA"
        strokeWidth="0.95"
        strokeLinecap="round"
      />

      {/* Delicate curved palm tree on the right */}
      <path
        d="M170 59C169 48 171 39 175 31"
        stroke="#89ACD0"
        strokeWidth="1.45"
        strokeLinecap="round"
      />
      <g stroke="#89ACD0" strokeWidth="1.2" strokeLinecap="round">
        <path d="M175 31C167 27 160 28 155 33" />
        <path d="M175 31C169 24 163 22 157 24" />
        <path d="M175 31C174 24 176 19 181 17" />
        <path d="M175 31C182 25 189 25 194 30" />
        <path d="M175 31C183 30 189 33 192 39" />
      </g>
    </svg>
  );
}

/* =========================================================
   FOOTER DATA
========================================================= */

const quickLinks = [
  { label: "الرئيسية", to: "/" },
  { label: "اكتشف الوجهات", to: "/destinations" },
  { label: "رحلاتي", to: "/my-trips" },
  { label: "الفنادق", to: "/hotels" },
  { label: "الريلز", to: "/reels" },
];

const services = [
  { label: "الفنادق والإقامات", to: "/hotels" },
  { label: "المطاعم والتجارب", to: "/restaurants" },
  { label: "المرشدون السياحيون", to: "/guides" },
  { label: "النقل السياحي", to: "/transport" },
  { label: "انضم كشريك خدمة", to: "/partner-register" },
];

/* =========================================================
   SECTION TITLE
========================================================= */

function FooterTitle({ icon, children }) {
  return (
    <div className="mb-5 flex items-center justify-start gap-2.5">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E4F2FF] text-[#0D8FE9]">
        {icon}
      </div>
      <h3 className="text-[17px] font-black text-[#082A5B]">{children}</h3>
    </div>
  );
}

/* =========================================================
   LINK LIST
========================================================= */

function FooterLinks({ items }) {
  return (
    <nav>
      <ul className="space-y-4">
        {items.map((item) => (
          <li key={item.label}>
            <Link
              to={item.to}
              className="group flex items-center justify-between text-[15px] font-medium text-[#183B6B] transition-colors duration-200 hover:text-[#079CF0]"
            >
              <span>{item.label}</span>
              <span className="text-[#5C83B0] transition-transform duration-200 group-hover:-translate-x-1 group-hover:text-[#079CF0]">
                <ChevronLeftIcon />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/* =========================================================
   SOCIAL BUTTON
========================================================= */

function SocialButton({ children, label }) {
  return (
    <a
      href="#social"
      onClick={(e) => e.preventDefault()}
      aria-label={label}
      className="flex h-[44px] w-[44px] items-center justify-center rounded-full bg-[#E6F2FF] text-[#0C3D78] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#D5EBFF] hover:text-[#098FE4]"
    >
      {children}
    </a>
  );
}

/* =========================================================
   HERO CTA
========================================================= */

function TravelCTA() {
  return (
    <section className="relative overflow-hidden rounded-[30px] border border-white/90 bg-[#DFF3FF] shadow-[0_18px_55px_rgba(46,110,168,0.09)]">
      <img
        src={heroImage}
        alt=""
        loading="lazy"
        decoding="async"
        fetchPriority="low"
        className="absolute inset-0 h-full w-full object-cover"
      />

      {/* Soft white central haze */}
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(255,255,255,0.04)_0%,rgba(255,255,255,0.58)_26%,rgba(255,255,255,0.90)_50%,rgba(255,255,255,0.74)_68%,rgba(255,255,255,0.04)_100%)]" />
      <div className="absolute inset-0 bg-gradient-to-b from-white/5 via-transparent to-white/5" />

      {/* Airplane & vapor trail */}
      <div className="pointer-events-none absolute right-[6%] top-1 hidden h-[130px] w-[340px] lg:block">
        <AirplaneDecoration />
      </div>

      {/* Left handwritten note */}
      <div className="pointer-events-none absolute left-[6%] top-[68px] hidden -rotate-[7deg] text-center lg:block">
        <p
          className="text-[18px] leading-[1.6] text-[#173E70]"
          style={{ fontFamily: "'Segoe Print', 'Comic Sans MS', cursive" }}
        >
          عالم أحلى
          <br />
          في رحلتك القادمة
        </p>
        <svg width="86" height="16" viewBox="0 0 86 16" className="mx-auto mt-1" fill="none">
          <path d="M4 13C30 4 52 2.5 82 4.5" stroke="#0A96F3" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </div>

      {/* Right handwritten note */}
      <div className="pointer-events-none absolute right-[5.5%] top-[74px] hidden rotate-[6deg] text-center lg:block">
        <p
          className="text-[17px] leading-[1.6] text-[#173E70]"
          style={{ fontFamily: "'Segoe Print', 'Comic Sans MS', cursive" }}
        >
          رحلات
          <br />
          تصنع قصصًا أجمل
        </p>
        <svg width="46" height="14" viewBox="0 0 46 14" className="mx-auto mt-1" fill="none">
          <path d="M3 11C18 5.5 29 4.5 43 4" stroke="#0A96F3" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </div>

      {/* CTA content */}
      <div className="relative z-10 flex min-h-[340px] items-center justify-center px-5 py-9 sm:min-h-[355px] md:px-8">
        <div className="mx-auto max-w-[740px] text-center">
          <div className="mb-4 flex items-center justify-center gap-4">
            <span className="hidden h-[2px] w-[38px] bg-[#199FEF] sm:block" />
            <span className="rounded-full bg-[#D5EBFF]/90 px-6 py-2 text-[14.5px] font-bold text-[#113E75] backdrop-blur-[2px]">
              جاهز لرحلة تشبهك؟
            </span>
            <span className="hidden h-[2px] w-[38px] bg-[#199FEF] sm:block" />
          </div>

          <h2 className="text-[32px] font-black leading-[1.25] tracking-[-1px] text-[#092E61] sm:text-[40px] lg:text-[48px]">
            ابدأ التخطيط الذكي لرحلتك الآن
          </h2>

          <p className="mx-auto mt-3.5 max-w-[680px] text-[15.5px] font-medium leading-[1.85] text-[#21446F] sm:text-[17.5px]">
            أخبرنا بما تحب، ودع Travora يبني لك رحلة تناسب وقتك وميزانيتك واهتماماتك.
          </p>

          <div className="mt-7 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
            <Link
              to="/my-trips"
              className="flex h-[58px] min-w-[260px] items-center justify-center gap-3 rounded-[20px] bg-gradient-to-l from-[#1877F2] via-[#128EEA] to-[#17B9E5] px-7 text-[18px] font-black text-white shadow-[0_12px_26px_rgba(25,126,228,0.24)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_rgba(25,126,228,0.3)]"
            >
              <SparkleIcon size={20} />
              <span>ابدأ تخطيط رحلتي</span>
            </Link>

            <Link
              to="/destinations"
              className="flex h-[56px] min-w-[195px] items-center justify-center gap-3 rounded-[18px] border border-[#8DBBEA] bg-white/65 px-6 text-[16px] font-black text-[#0C376E] backdrop-blur-[4px] transition-all duration-200 hover:bg-white/90"
            >
              <span>اكتشف الوجهات</span>
              <ChevronLeftIcon />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* =========================================================
   NEWSLETTER
========================================================= */

function Newsletter() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail("");
  };

  return (
    <section className="relative overflow-hidden rounded-[24px] border border-[#D9EAF9] bg-white/75 px-5 pb-4 pt-6 shadow-[0_12px_36px_rgba(70,118,166,0.06)] backdrop-blur-sm">
      <div className="flex items-start gap-3.5">
        <div className="flex h-[56px] w-[56px] shrink-0 items-center justify-center rounded-[18px] bg-[#E2F2FF] text-[#0795E7]">
          <PaperPlaneIcon />
        </div>

        <div>
          <h3 className="text-[17.5px] font-black text-[#092E60]">
            ابقَ على اطلاع بأفضل الرحلات
          </h3>
          <p className="mt-1.5 text-[12.5px] font-medium leading-[1.75] text-[#547299]">
            نصائح سفر، وجهات ملهمة، وتحديثات ذكية من Travora
          </p>
        </div>
      </div>

      <form className="mt-4" onSubmit={handleSubmit}>
        <label className="flex h-[46px] items-center rounded-[14px] border border-[#C3DDF4] bg-white px-3.5">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (subscribed) setSubscribed(false);
            }}
            placeholder="أدخل بريدك الإلكتروني"
            aria-label="البريد الإلكتروني"
            className="h-full min-w-0 flex-1 border-none bg-transparent text-[13.5px] text-[#183B69] outline-none placeholder:text-[#90A7C2]"
          />
          <span className="text-[#7298C0]">
            <MailIcon size={17} />
          </span>
        </label>

        <button
          type="submit"
          className="mt-2.5 h-[46px] w-full rounded-[14px] bg-gradient-to-l from-[#087AED] to-[#17A9EE] text-[15px] font-black text-white shadow-[0_8px_18px_rgba(22,137,231,0.18)] transition-transform duration-200 hover:-translate-y-0.5"
        >
          {subscribed ? "تم الاشتراك بنجاح ✓" : "اشترك"}
        </button>
      </form>

      <div className="mt-5 flex items-end justify-between gap-2">
        <p
          className="pb-1 text-[12.5px] leading-[1.7] text-[#7998BB]"
          style={{ fontFamily: "'Segoe Print', 'Comic Sans MS', cursive" }}
        >
          مغامرات أفضل
          <br />
          تبدأ من هنا ..
        </p>
        <MountainSketch />
      </div>
    </section>
  );
}

/* =========================================================
   CONTACT
========================================================= */

function ContactSection() {
  return (
    <section className="h-full border-[#D7E8F6] lg:border-l lg:pl-6">
      <FooterTitle icon={<HeadsetIcon />}>تواصل معنا</FooterTitle>

      <div className="space-y-4 text-[14.5px] text-[#153965]">
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="block text-[13px] font-medium text-[#547299]">البريد:</span>
            <a href="mailto:hello@travora.com" className="mt-0.5 block font-semibold hover:text-[#0799EB]">
              hello@travora.com
            </a>
          </div>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E4F2FF] text-[#158DE1]">
            <MailIcon />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="block text-[13px] font-medium text-[#547299]">الهاتف:</span>
            <a href="tel:+201000000000" dir="ltr" className="mt-0.5 block font-semibold hover:text-[#0799EB]">
              +20 100 000 0000
            </a>
          </div>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E4F2FF] text-[#158DE1]">
            <PhoneIcon />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="font-medium">القاهرة، مصر</span>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E4F2FF] text-[#158DE1]">
            <PinIcon />
          </div>
        </div>
      </div>

      <div className="my-6 h-px bg-[#D5E7F6]" />

      <div dir="ltr" className="flex gap-2.5">
        <SocialButton label="Instagram">
          <InstagramIcon />
        </SocialButton>
        <SocialButton label="X">
          <XIcon />
        </SocialButton>
        <SocialButton label="Facebook">
          <FacebookIcon />
        </SocialButton>
        <SocialButton label="YouTube">
          <YouTubeIcon />
        </SocialButton>
      </div>
    </section>
  );
}

/* =========================================================
   BRAND SECTION
========================================================= */

function BrandSection() {
  return (
    <section className="h-full">
      <TravoraLogo />

      <p className="mt-5 max-w-[255px] text-[14.5px] font-medium leading-[1.85] text-[#264A76]">
        منصة سياحية ذكية تساعدك على اكتشاف الوجهات، بناء رحلتك، وإعادة ترتيبها بذكاء أثناء السفر.
      </p>

      <div className="my-6 h-px bg-[#D1E3F3]" />

      <p
        className="max-w-[240px] -rotate-[4deg] text-[14.5px] leading-[1.75] text-[#7095BE]"
        style={{ fontFamily: "'Segoe Print', 'Comic Sans MS', cursive" }}
      >
        المكان مجرد بداية ..
        <br />
        والقصة تبدأ مع Travora
      </p>

      <svg width="78" height="18" viewBox="0 0 78 18" className="mr-14 mt-1.5" fill="none">
        <path d="M3 15C24 6.5 44 3.5 74 3" stroke="#63A9E7" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </section>
  );
}

/* =========================================================
   MAIN FOOTER
========================================================= */

export default function Footer() {
  return (
    <footer
      dir="rtl"
      className="relative overflow-hidden bg-[#F7FBFF] font-['Cairo',Arial,sans-serif] text-[#102F5C]"
    >
      {/* Subtle topographic background corners */}
      <TopographicPattern className="pointer-events-none absolute -left-[70px] -top-[60px] h-[440px] w-[480px]" />
      <TopographicPattern className="pointer-events-none absolute -right-[70px] -top-[60px] h-[440px] w-[480px] scale-x-[-1]" />

      {/* Delicate botanical palm fronds in bottom corners */}
      <PalmLeaves className="pointer-events-none absolute -bottom-[28px] -left-[24px] h-[300px] w-[320px]" />
      <PalmLeaves flip className="pointer-events-none absolute -bottom-[28px] -right-[24px] h-[300px] w-[320px]" />

      <div className="relative z-10 mx-auto max-w-[1380px] px-4 pb-8 pt-[60px] sm:px-6 lg:px-8">
        <TravelCTA />

        <div className="mt-[40px] grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-[1.45fr_1fr_1.05fr_1.15fr_1.45fr] lg:gap-0">
          <div className="lg:pl-7">
            <BrandSection />
          </div>

          <section className="border-[#D7E8F6] lg:border-r lg:px-7">
            <FooterTitle icon={<LinkIcon />}>روابط سريعة</FooterTitle>
            <FooterLinks items={quickLinks} />
          </section>

          <section className="border-[#D7E8F6] lg:border-r lg:px-7">
            <FooterTitle icon={<SettingsIcon />}>الخدمات</FooterTitle>
            <FooterLinks items={services} />
          </section>

          <div className="lg:px-7">
            <ContactSection />
          </div>

          <div className="lg:pr-7">
            <Newsletter />
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-[38px] border-t border-[#D2E5F5] pt-6">
          <div className="flex flex-col-reverse items-center justify-between gap-4 md:flex-row">
            <p className="text-center text-[13px] font-semibold text-[#183B68] md:text-right">
              © 2026 Travora. جميع الحقوق محفوظة
            </p>

            <nav className="flex flex-wrap items-center justify-center gap-4 text-[13px] font-semibold text-[#173B68] md:justify-end">
              <Link to="/destinations" className="transition hover:text-[#0798E9]">
                الأسئلة الشائعة
              </Link>
              <span className="text-[#94B1CF]">|</span>
              <Link to="/partner-register" className="transition hover:text-[#0798E9]">
                الشروط والأحكام
              </Link>
              <span className="text-[#94B1CF]">|</span>
              <Link to="/" className="transition hover:text-[#0798E9]">
                سياسة الخصوصية
              </Link>
            </nav>
          </div>

          <div className="mt-5 flex items-center justify-center gap-4 text-[#7397BB]">
            <span className="h-px w-[90px] bg-[#A7C4DF]" />
            <span
              className="text-[14px]"
              style={{ fontFamily: "'Segoe Print', 'Comic Sans MS', cursive" }}
            >
              رحلات أذكى .. لحياة أجمل ..
            </span>
            <span className="h-px w-[90px] bg-[#A7C4DF]" />
          </div>
        </div>
      </div>
    </footer>
  );
}
