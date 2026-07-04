import localFont from "next/font/local";

export const lineSeedSansTH = localFont({
  src: [
    {
      path: "../../public/fonts/line-seed-sans-th/LINESeedSansTH_W_Th.woff",
      weight: "100",
      style: "normal",
    },
    {
      path: "../../public/fonts/line-seed-sans-th/LINESeedSansTH_W_Rg.woff",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/line-seed-sans-th/LINESeedSansTH_W_Bd.woff",
      weight: "700",
      style: "normal",
    },
    {
      path: "../../public/fonts/line-seed-sans-th/LINESeedSansTH_W_XBd.woff",
      weight: "800",
      style: "normal",
    },
    {
      path: "../../public/fonts/line-seed-sans-th/LINESeedSansTH_W_He.woff",
      weight: "900",
      style: "normal",
    },
  ],
  variable: "--font-line-seed",
  fallback: ["Noto Sans Thai", "sans-serif"],
  display: "swap",
});
