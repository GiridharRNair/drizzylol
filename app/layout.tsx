import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import { preconnect } from "react-dom";
import "./globals.css";
import { AppSidebar } from "@/components/app-sidebar";
import { NewPlaylistDialog } from "@/components/new-playlist-dialog";
import { PlayerDock } from "@/components/player-bar";
import { PlayerProvider } from "@/components/player-provider";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { SiteFooter } from "@/components/site-footer";
import { Toaster } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ViewProvider } from "@/components/view-provider";
import { getEraCounts, MEDIA_URL } from "@/lib/catalog";
import { cn } from "@/lib/utils";

const figtree = Figtree({
    variable: "--font-figtree",
    subsets: ["latin"],
});

export const metadata: Metadata = {
    metadataBase: new URL("https://drizzy.lol"),
    title: "6ix leaks",
    description: "listen to Drake's unreleased music catalog",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
    // Content comes from here, so connect before the first one is requested.
    preconnect(MEDIA_URL);
    const counts = await getEraCounts();

    return (
        <html lang="en" className={cn("h-full antialiased", figtree.variable)}>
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
                                {/* Clipped so a toast sliding in doesn't make the page longer. */}
                                <SidebarInset className="@container overflow-y-clip">
                                    {children}
                                    <SiteFooter />
                                    <div className="pointer-events-none sticky bottom-0 z-20">
                                        <Toaster />
                                        <PlayerDock />
                                    </div>
                                </SidebarInset>
                                <NewPlaylistDialog />
                            </SidebarProvider>
                        </ViewProvider>
                    </PlayerProvider>
                </TooltipProvider>
            </body>
        </html>
    );
}
