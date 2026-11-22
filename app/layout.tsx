import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Suspense } from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";
import { AppSidebar } from "@/components/app-sidebar";
import { PlayerDock } from "@/components/player-bar";
import { PlayerProvider } from "@/components/player-provider";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ViewProvider } from "@/components/view-provider";
import { getEraCounts } from "@/lib/catalog";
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
    description: "listen to Drake's unreleased music catalog",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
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
                            {/* Reading the sidebar cookie is per-request data, so under Cache
                                Components it needs a Suspense boundary. Everything inside renders
                                per request (with cached data) instead of from prerendered HTML:
                                the cost of opening with the sidebar as the visitor left it. */}
                            <Suspense>
                                <SavedSidebar counts={counts}>
                                    {children}
                                </SavedSidebar>
                            </Suspense>
                        </ViewProvider>
                    </PlayerProvider>
                </TooltipProvider>
                <Analytics />
                <SpeedInsights />
            </body>
        </html>
    );
}

// Written by SidebarProvider whenever the sidebar is toggled (SIDEBAR_COOKIE_NAME in
// components/ui/sidebar.tsx); "false" means it was collapsed.
const SIDEBAR_COOKIE = "sidebar_state";

async function SavedSidebar({
    counts,
    children,
}: {
    counts: Record<string, number>;
    children: React.ReactNode;
}) {
    const cookieStore = await cookies();
    const open = cookieStore.get(SIDEBAR_COOKIE)?.value !== "false";

    return (
        <SidebarProvider
            defaultOpen={open}
            style={
                {
                    "--sidebar-width": "18rem",
                    "--sidebar-width-icon": "3.5rem",
                } as React.CSSProperties
            }
        >
            <AppSidebar counts={counts} />
            {/* A size container, so full-width pieces of a page (the search bar) can
                span the area beside the sidebar, not the window. */}
            <SidebarInset className="@container">
                {children}
                <PlayerDock />
            </SidebarInset>
        </SidebarProvider>
    );
}
