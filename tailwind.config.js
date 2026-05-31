/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        'pixel-bg': '#0a0a0f',
        'pixel-surface': '#12121a',
        'pixel-border': '#1e1e2e',
        'neon-green': '#00ff88',
        'neon-green-dim': '#00cc6a',
        'pixel-purple': '#b44dff',
        'pixel-purple-dim': '#8a3acc',
        'pixel-amber': '#ffaa00',
      },
      fontFamily: {
        'pixel': ['"Press Start 2P"', 'cursive'],
        'mono': ['"Share Tech Mono"', 'monospace'],
      },
      boxShadow: {
        'neon-green': '0 0 10px #00ff8855, 0 0 30px #00ff8822',
        'neon-purple': '0 0 10px #b44dff55, 0 0 30px #b44dff22',
        'pixel-inset': 'inset 2px 2px 0px #ffffff15, inset -2px -2px 0px #00000040',
      },
      animation: {
        'crt-flicker': 'crtFlicker 0.15s infinite',
        'pixel-blink': 'pixelBlink 1s step-end infinite',
        'scanline': 'scanline 8s linear infinite',
        'glow-pulse': 'glowPulse 2s ease-in-out infinite',
        'slide-up': 'slideUp 0.5s ease-out',
        'fade-in': 'fadeIn 0.6s ease-out',
        'pixel-reveal': 'pixelReveal 1.5s ease-out',
      },
      keyframes: {
        crtFlicker: {
          '0%': { opacity: '0.97' },
          '50%': { opacity: '1' },
          '100%': { opacity: '0.98' },
        },
        pixelBlink: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0' },
        },
        scanline: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' },
        },
        glowPulse: {
          '0%, 100%': { boxShadow: '0 0 10px #00ff8855, 0 0 30px #00ff8822' },
          '50%': { boxShadow: '0 0 20px #00ff8888, 0 0 50px #00ff8844' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        pixelReveal: {
          '0%': { filter: 'blur(8px) saturate(0)', transform: 'scale(1.05)' },
          '50%': { filter: 'blur(3px) saturate(0.5)', transform: 'scale(1.02)' },
          '100%': { filter: 'blur(0px) saturate(1)', transform: 'scale(1)' },
        },
      },
    },
  },
  plugins: [],
};
