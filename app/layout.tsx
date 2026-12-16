import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { preconnect } from "react-dom";
import "./globals.css";
import { AppSidebar } from "@/components/app-sidebar";
import { PlayerDock } from "@/components/player-bar";
import { PlayerProvider } from "@/components/player-provider";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ViewProvider } from "@/components/view-provider";
import { getEraCounts, MEDIA_URL } from "@/lib/catalog";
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
    // Makes link-preview image paths absolute; a static export has no host to infer.
    metadataBase: new URL("https://drizzy.lol"),
    title: "6ix leaks",
    description: "listen to Drake's unreleased music catalog",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
    // Covers and audio come from here, so connect before the first one is requested.
    preconnect(MEDIA_URL);
    const counts = await getEraCounts();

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
                <TooltipProvider>
                    <PlayerProvider>
                        <ViewProvider>
                            <SidebarProvider
                                open
                                style={
                                    {
                                        "--sidebar-width": "18rem",
                                    } as React.CSSProperties
                                }
                            >
                                <AppSidebar counts={counts} />
                                <SidebarInset className="@container">
                                    {children}
                                    <PlayerDock />
                                </SidebarInset>
                            </SidebarProvider>
                        </ViewProvider>
                    </PlayerProvider>
                </TooltipProvider>
            </body>
        </html>
    );
}
