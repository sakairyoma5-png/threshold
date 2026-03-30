import { Link, useLocation } from "wouter";
import { Moon, Sun, Bell, LogOut, Shield, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTheme } from "@/components/theme-provider";
import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import type { Notification } from "@shared/models/threshold";

export function Navbar() {
  const { theme, toggleTheme } = useTheme();
  const { user, isAuthenticated } = useAuth();
  const [location] = useLocation();

  const { data: notifications } = useQuery<Notification[]>({
    queryKey: ["/api/notifications"],
    enabled: isAuthenticated,
    refetchInterval: 60000,
  });
  const unreadCount = notifications?.filter((n) => !n.isRead).length ?? 0;
  const navLinks = [
    { href: "/", label: "ホーム" },
    { href: "/events", label: "イベント" },
    { href: "/wishes", label: "リクエスト" },
    { href: "/discover", label: "おすすめ" },
  ];

  return (
    <nav className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between gap-4 h-16">
          <div className="flex items-center gap-6">
            <Link href="/" data-testid="link-home">
              <span className="font-display text-xl font-bold tracking-[0.15em] text-foreground cursor-pointer">
                THRESHOLD
              </span>
            </Link>

            <div className="hidden md:flex items-center gap-1">
              {navLinks.map((link) => (
                <Link key={link.href} href={link.href}>
                  <Button
                    variant="ghost"
                    size="sm"
                    data-testid={`link-nav-${link.label}`}
                    className={`font-body text-sm ${
                      location === link.href ? "text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {link.label}
                  </Button>
                </Link>
              ))}
              {isAuthenticated && (user?.role === "venue" || user?.role === "admin") && (
                <Link href="/venue">
                  <Button
                    variant="ghost"
                    size="sm"
                    data-testid="link-nav-venue"
                    className={`font-body text-sm ${location === "/venue" ? "text-foreground" : "text-muted-foreground"}`}
                  >
                    <Store className="w-3.5 h-3.5 mr-1" />
                    店舗
                  </Button>
                </Link>
              )}
              {isAuthenticated && user?.role === "admin" && (
                <Link href="/admin">
                  <Button
                    variant="ghost"
                    size="sm"
                    data-testid="link-nav-admin"
                    className={`font-body text-sm ${location === "/admin" ? "text-foreground" : "text-muted-foreground"}`}
                  >
                    <Shield className="w-3.5 h-3.5 mr-1" />
                    管理
                  </Button>
                </Link>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="icon"
              variant="ghost"
              onClick={toggleTheme}
              data-testid="button-theme-toggle"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>

            {isAuthenticated ? (
              <>
                <Link href="/notifications">
                  <Button size="icon" variant="ghost" data-testid="button-notifications" className="relative">
                    <Bell className="w-4 h-4" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" data-testid="badge-unread-notifications" />
                    )}
                  </Button>
                </Link>

                <Link href="/mypage" data-testid="link-mypage">
                  <Button variant="ghost" size="icon" className="rounded-full">
                    <Avatar className="w-7 h-7">
                      <AvatarImage src={user?.profileImageUrl || undefined} />
                      <AvatarFallback className="text-xs bg-primary text-primary-foreground">
                        {user?.firstName?.[0] || user?.email?.[0]?.toUpperCase() || "U"}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </Link>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" data-testid="button-user-menu" className="w-7 h-7">
                      <LogOut className="w-3.5 h-3.5 text-muted-foreground" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-40">
                    <DropdownMenuItem
                      data-testid="button-logout"
                      className="cursor-pointer"
                      onClick={() => { window.location.href = "/api/logout"; }}
                    >
                      <LogOut className="w-4 h-4 mr-2" />
                      ログアウト
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <Button
                size="sm"
                data-testid="button-login"
                onClick={() => { window.location.href = "/api/login"; }}
              >
                ログイン
              </Button>
            )}

          </div>
        </div>
      </div>
    </nav>
  );
}
