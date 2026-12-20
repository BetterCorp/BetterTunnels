/** @jsxImportSource jsx-htmx */

// The rings share a local axis. Draw the far end of the tunnel first.
export function tunnel() {
  return (
    <svg viewBox="0 0 640 480" class="bt-tunnel" aria-hidden="true" fill="none">
      <defs>
        <pattern id="bt-grid" width="92" height="46" patternUnits="userSpaceOnUse">
          <path d="M0 23 46 0 92 23 46 46Z" stroke="#a2c6fc" stroke-width=".8" />
          <circle cx="46" cy="0" r="2" fill="#80b3ff" />
        </pattern>
        <radialGradient id="bt-fade">
          <stop offset=".48" stop-color="white" />
          <stop offset="1" stop-color="white" stop-opacity="0" />
        </radialGradient>
        <mask id="bt-floor">
          <ellipse cx="331" cy="270" rx="355" ry="237" fill="url(#bt-fade)" />
        </mask>
        <linearGradient id="bt-glass" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop stop-color="#96dcff" />
          <stop offset=".035" stop-color="#e8faff" />
          <stop offset=".13" stop-color="#6ac0ff" />
          <stop offset=".32" stop-color="#1575ff" />
          <stop offset=".63" stop-color="#043ae6" />
          <stop offset=".86" stop-color="#0029bd" />
          <stop offset=".96" stop-color="#0959fe" />
          <stop offset="1" stop-color="#7bcfff" />
        </linearGradient>
        <linearGradient id="bt-rim" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop stop-color="#f8ffff" />
          <stop offset=".32" stop-color="#69c8ff" />
          <stop offset=".52" stop-color="#287dff" />
          <stop offset=".78" stop-color="#013ed7" />
          <stop offset="1" stop-color="#acfaff" />
        </linearGradient>
        <radialGradient id="bt-core" cx="73%" cy="52%" r="62%">
          <stop stop-color="#ecffff" />
          <stop offset=".16" stop-color="#44dfff" />
          <stop offset=".34" stop-color="#047dff" />
          <stop offset=".6" stop-color="#0036d2" />
          <stop offset=".85" stop-color="#001b93" />
          <stop offset="1" stop-color="#0656f5" />
        </radialGradient>
        <filter id="bt-glow" x="-60%" y="-70%" width="220%" height="240%">
          <feGaussianBlur stdDeviation="13" />
        </filter>
        <filter id="bt-soft">
          <feGaussianBlur stdDeviation="3" />
        </filter>
        <linearGradient id="bt-ray">
          <stop stop-color="#2373ff" stop-opacity="0" />
          <stop offset=".25" stop-color="#3389ff" />
          <stop offset=".68" stop-color="#0bd9ff" />
          <stop offset="1" stop-color="#fff" />
        </linearGradient>
      </defs>
      <g mask="url(#bt-floor)">
        <path fill="url(#bt-grid)" opacity=".65" d="M0 0H640V480H0Z" />
        <g stroke="#77adff" stroke-width="1.2">
          <path d="m-5 232 92 46 230-115 322 161M44 368l138 69 415-208" />
          <path d="m92 92 460 230-185 92M230 46l368 184" stroke-dasharray="4 5" />
        </g>
      </g>
      <ellipse
        cx="350"
        cy="332"
        rx="175"
        ry="37"
        fill="#3882ff"
        opacity=".22"
        transform="rotate(-17 350 332)"
        filter="url(#bt-glow)"
      />
      <g transform="translate(234 270) rotate(-23)">
        <path d="M184 0h290" stroke="#46acff" stroke-width="27" filter="url(#bt-glow)" />
        {[-24, -13, 0, 9, 21].map((y) => (
          <path d={`M198 0 Q300 ${y} 454 ${y}`} stroke="url(#bt-ray)" stroke-width={y === 0 ? 5 : 1.7} />
        ))}
        {[294, 268].map((x) => (
          <ellipse
            cx={x}
            rx="75"
            ry="120"
            stroke="#74afff"
            opacity=".65"
            stroke-dasharray={x === 294 ? "3 5" : "none"}
          />
        ))}
        {[205, 159, 113, 67, 21].map((x, i) => (
          <g transform={`translate(${x} 0)`} opacity={0.5 + i * 0.12}>
            <path d="M0 -123H43A77 123 0 0 1 43 123H0Z" fill="url(#bt-glass)" stroke="#2980ff" />
            <ellipse rx="77" ry="123" fill="url(#bt-rim)" stroke="#d3faff" stroke-width="1.6" />
            <path d="M43 -122A77 123 0 0 1 43 122" stroke="#c0edff" stroke-width="1.8" />
            <path d="M37 -122A77 123 0 0 1 37 122" stroke="#fff" opacity=".5" />
            <path d="M12 -122A77 123 0 0 1 12 122" stroke="#226eff" />
            <path d="M3 -122A77 123 0 0 1 3 122" stroke="white" opacity=".6" stroke-width="2" />
          </g>
        ))}
        <ellipse cx="21" rx="73" ry="118" fill="url(#bt-core)" stroke="#e1ffff" stroke-width="2" />
        {Array.from({ length: 13 }, (_, i) => (
          <ellipse
            cx={20 + i * 3}
            rx={69 - i * 4}
            ry={112 - i * 6.8}
            stroke={i % 3 === 0 ? "#8aefff" : "#388cff"}
            stroke-width={i % 3 === 0 ? 1.7 : 0.95}
            opacity={0.9 - i * 0.036}
          />
        ))}
        <ellipse cx="57" rx="22" ry="38" fill="#98faff" filter="url(#bt-glow)" />
        <ellipse cx="57" rx="10" ry="21" fill="white" filter="url(#bt-soft)" />
        <ellipse cx="-5" rx="76" ry="123" stroke="#3381ff" stroke-width="1.2" />
        <ellipse cx="-24" rx="76" ry="123" stroke="#63acff" stroke-dasharray="3 5" />
        <path
          d="M-254 14C-153 14 -115 -8 55 0"
          stroke="#1b90ff"
          stroke-width="38"
          opacity=".72"
          filter="url(#bt-glow)"
        />
        {[-49, -40, -27, -20, -9, 0, 7, 17, 28, 40, 52].map((y) => (
          <path d={`M-260 ${y} Q-131 ${y * 0.6} 58 0`} stroke="url(#bt-ray)" stroke-width={y === 0 ? 6 : 1.6} />
        ))}
        <path d="M-171 1 58 0" stroke="white" stroke-width="3" filter="url(#bt-soft)" />
        <path d="M-139 0H58" stroke="white" stroke-width="2" />
        {[-18, -9, 13, 22].map((y, i) => (
          <path
            d={`M${-151 + i * 24} ${y}l34 ${-y * 0.18}`}
            stroke="white"
            stroke-linecap="round"
            stroke-width="2.1"
          />
        ))}
      </g>
      <g stroke="#538fff" stroke-dasharray="3 4">
        <path d="M103 321v64h54M553 137V67h-54" />
      </g>
      {[
        [103, 321, 5],
        [553, 137, 5],
        [461, 65, 3],
        [139, 174, 3],
        [475, 343, 3],
        [537, 267, 3],
        [362, 408, 3],
        [66, 213, 2]
      ].map(([x, y, r]) => (
        <circle cx={x} cy={y} r={r} fill="#136dff" stroke="white" stroke-width="1.5" />
      ))}
      <path
        d="M124 111h12m-6 -6v12M552 311h12m-6 -6v12M295 66h9m-4.5 -4.5v9M395 367h10m-5 -5v10"
        stroke="#4594ff"
        stroke-width="1.5"
      />
    </svg>
  );
}
