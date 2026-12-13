import { DM_Sans, Estedad } from "next/font/google";
import { Toaster } from "sonner";
import QueryProvider from "@/lib/query-provider";
import "./globals.css";

const estedad = Estedad({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-estedad",
  display: "swap",
  adjustFontFallback: false,
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-latin",
  display: "swap",
  adjustFontFallback: false,
});

const latinFontName = dmSans.style.fontFamily.split(",")[0];

export const metadata = {
  title: "یدک‌جلوبندی | فروشگاه قطعات تخصصی جلوبندی و تعلیق خودرو",
  description:
    "مرجع تخصصی خرید آنلاین لوازم جلوبندی و زیربندی انواع خودروهای ایرانی (پژو، پراید، سمند، تیبا، دنا) با ضمانت کتبی اصالت کالا",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="fa"
      dir="rtl"
      className={`${estedad.variable} ${dmSans.variable}`}
      style={{ "--font-latin-clean": latinFontName }}
    >
      <body className="min-h-screen bg-background font-sans antialiased text-foreground">
        <QueryProvider>
          {children}
          <Toaster
            position="top-center"
            dir="rtl"
            richColors
            closeButton
            toastOptions={{
              className: "font-sans text-sm",
            }}
          />
        </QueryProvider>
      </body>
    </html>
  );
}
