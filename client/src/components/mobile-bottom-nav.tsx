import { Link, useLocation } from "wouter";
import { Home, CalendarDays, Sparkles, Star, User } from "lucide-react";

const navItems = [
  { href: "/", label: "ホーム", icon: Home },
  { href: "/events", label: "イベント", icon: CalendarDays },
  { href: "/discover", label: "おすすめ", icon: Sparkles },
  { href: "/wishes", label: "リクエスト", icon: Star },
  { href: "/mypage", label: "マイページ", icon: User },
];

export function MobileBottomNav() {
  const [location] = useLocation();

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-border/50 bg-background/95 backdrop-blur-xl md:hidden"
      data-testid="mobile-bottom-nav"
    >
      <div className="flex items-center justify-around gap-1 h-14">
        {navItems.map((item) => {
          const isActive =
            item.href === "/"
              ? location === "/"
              : location.startsWith(item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex flex-col items-center justify-center gap-0.5 flex-1 py-1 no-underline"
              data-testid={`mobile-nav-${item.label}`}
            >
              <Icon
                className={`w-5 h-5 transition-colors ${
                  isActive
                    ? "text-foreground"
                    : "text-muted-foreground"
                }`}
              />
              <span
                className={`text-[10px] font-body leading-tight transition-colors ${
                  isActive
                    ? "text-foreground font-medium"
                    : "text-muted-foreground"
                }`}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
