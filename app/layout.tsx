import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AppSidebar } from "@/components/app-sidebar";
import { PlayerDock } from "@/components/player-bar";
import { PlayerProvider } from "@/components/player-provider";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getEras } from "@/lib/api";
import { cn } from "@/lib/utils";

const geistSans = Geist({
    variable: "--font-geist-sans",
    subsets: ["latin"],
});

const geistMono = Geist_Mono({
    variable: "--font-geist-mono",
    subsets: ["latin"],
});

export const metadata: Metadata = {
    title: "6ix leaks",
    description: "drizzy's unreleased music catalog, curated by the community",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
    const eras = await getEras();

    return (
        <html
            lang="en"
            className={cn(
                "h-full antialiased",
                geistSans.variable,
                geistMono.variable,
            )}
        >
            <body className="min-h-full flex flex-col overflow-x-clip">
                {/* The root layout survives navigation, so the song keeps playing and the
                    sidebar stays as it was across pages. */}
                <TooltipProvider>
                    <PlayerProvider>
                        <SidebarProvider
                            style={
                                {
                                    "--sidebar-width": "18rem",
                                    "--sidebar-width-icon": "3.5rem",
                                } as React.CSSProperties
                            }
                        >
                            <AppSidebar eras={eras} />
                            {/* A size container, so full-width pieces of a page (the search
                                bar) can span the area beside the sidebar, not the window. */}
                            <SidebarInset className="@container">
                                {children}
                                <PlayerDock />
                            </SidebarInset>
                        </SidebarProvider>
                    </PlayerProvider>
                </TooltipProvider>
                <Analytics />
                <SpeedInsights />
            </body>
        </html>
    );
}
