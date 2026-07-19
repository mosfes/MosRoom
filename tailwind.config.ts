import { heroui } from "@heroui/react";
import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./node_modules/@heroui/theme/dist/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#FFFFFF",
        surface: "#F8FAFC",
        "surface-sunken": "#F1F5F9",
        ink: "#0F172A",
        muted: "#475569",
        outline: "#E2E8F0",
        
        "primary-sky": "#3B82F6",
        "primary-hover": "#1D4ED8",
        "sky-soft": "#DBEAFE",
        
        "success-leaf": "#22C55E",
        "success-soft": "#DCFCE7",
        
        "warning-sun": "#FBBF24",
        "warning-deep": "#D97706",
        
        "danger-coral": "#F87171",
        "danger-soft": "#FEE2E2",
        
        "accent-berry": "#A855F7",
      },
      fontFamily: {
        sans: ['"Atkinson Hyperlegible"', '"Noto Sans Thai"', 'sans-serif'],
      },
    },
  },
  darkMode: "class",
  plugins: [
    heroui({
      themes: {
        light: {
          colors: {
            primary: {
              DEFAULT: "#3B82F6",
              foreground: "#FFFFFF",
            },
            success: {
              DEFAULT: "#22C55E",
              foreground: "#FFFFFF",
            },
            warning: {
              DEFAULT: "#FBBF24",
              foreground: "#0F172A",
            },
            danger: {
              DEFAULT: "#F87171",
              foreground: "#FFFFFF",
            },
            background: "#FFFFFF",
          },
        },
        dark: {
          colors: {
            background: "#0F172A",
            primary: {
              DEFAULT: "#3B82F6",
              foreground: "#FFFFFF",
            },
          }
        }
      },
      layout: {
        radius: {
          small: "12px",
          medium: "16px",
          large: "20px",
        }
      }
    }),
  ],
};

export default config;
