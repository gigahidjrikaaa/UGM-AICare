import type { Metadata } from "next";
import "./globals.css";
import { Plus_Jakarta_Sans } from 'next/font/google'
import ClientProvider from "@/components/auth/ClientProvider";
import QueryProvider from "@/components/providers/QueryProvider";
import { Suspense } from "react";
import GlobalSkeleton from "@/components/ui/GlobalSkeleton";
import { ClientOnlyToaster } from "@/components/ui/ClientOnlyToaster";
import HydrationSafeWrapper from "@/components/layout/HydrationSafeWrapper";
import { getSiteUrl } from "@/lib/siteUrl";

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  display: 'swap',
})

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "UGM-AICare | Pendamping Kesehatan Mental AI Mahasiswa UGM",
    template: "%s | UGM-AICare",
  },
  description:
    "Pendamping kesehatan mental AI untuk mahasiswa UGM dengan chat Aika 24 jam, jurnal mood terenkripsi, dan rujukan opt-in ke konselor GMC UGM.",
  keywords: [
    "UGM-AICare",
    "UGM mental health support",
    "Aika AI assistant",
    "kesehatan mental mahasiswa UGM",
    "konseling GMC UGM",
    "mental health AI Indonesia",
  ],
  alternates: {
    canonical: siteUrl,
  },
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "UGM-AICare",
    title: "UGM-AICare | Pendamping Kesehatan Mental AI Mahasiswa UGM",
    description:
      "Chat Aika 24 jam, jurnal mood terenkripsi, dan jalur rujukan opt-in ke konselor GMC dan HPU UGM. Gratis dengan akun Google @mail.ugm.ac.id.",
    images: [
      {
        url: "/aicare_logo.png",
        width: 1200,
        height: 630,
        alt: "UGM-AICare",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "UGM-AICare | Pendamping Kesehatan Mental AI Mahasiswa UGM",
    description:
      "Chat Aika 24 jam, jurnal mood terenkripsi, dan rujukan opt-in ke konselor GMC UGM.",
    images: ["/aicare_logo.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: '/favicon.ico',
    apple: '/apple-icon.png',
  }
};
// Environment variables type checking
const checkEnvVariables = () => {
  const requiredEnvVars = [
    'NEXTAUTH_SECRET',
    'GOOGLE_CLIENT_ID',
    'GOOGLE_CLIENT_SECRET',
    'NEXTAUTH_URL',
    'INTERNAL_API_KEY',
    'NEXT_PUBLIC_API_URL',
  ];
  
  console.log("--- Environment Variable Check (Layout) ---");
  requiredEnvVars.forEach(varName => {
    const value = process.env[varName];
    if (!value) {
      console.warn(`[ENV CHECK] Missing required environment variable: ${varName}`);
    } else {
      // For sensitive keys, just log that they are set.
      if (varName.includes('SECRET') || varName.includes('KEY') || varName.includes('PASSWORD')) {
        console.log(`[ENV CHECK] ${varName} is set.`);
      } else {
        console.log(`[ENV CHECK] ${varName}: ${value}`);
      }
    }
  });
  console.log("------------------------------------------");
};

// Run the check only on the server during build/startup
checkEnvVariables();


export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="h-full">
      <body
        className={`${jakarta.variable} font-sans flex flex-col h-full`}
        suppressHydrationWarning={true}
      >
        <ClientProvider>
          <QueryProvider>
            <HydrationSafeWrapper>
                <Suspense fallback={<GlobalSkeleton />}>
                  {/* AppLayout is removed from here, children are rendered directly */}
                  {children}
                  <ClientOnlyToaster
                    position="top-right"
                    reverseOrder={false}
                    containerStyle={{ top: 76 }}
                    toastOptions={{
                      duration: 5000,
                      style: {
                        background: 'rgba(4, 17, 46, 0.94)',
                        color: '#fff',
                        border: '1px solid rgba(255, 255, 255, 0.12)',
                      },
                    }}
                  />
                </Suspense>
            </HydrationSafeWrapper>
          </QueryProvider>
        </ClientProvider>
      </body>
    </html>
  );
}
