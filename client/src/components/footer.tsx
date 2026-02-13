import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";

export function Footer({ className }: { className?: string }) {
  const { isAuthenticated } = useAuth();

  return (
    <footer className={`border-t bg-card/50 mt-16 ${className || ""}`} data-testid="footer">
      <div className="max-w-6xl mx-auto px-6 py-10">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 mb-8">
          <div>
            <h3 className="font-display text-sm font-semibold tracking-wider text-foreground mb-3" data-testid="footer-category-explore">
              体験を探す
            </h3>
            <ul className="space-y-2">
              <li>
                <Link href="/events" className="font-body text-sm text-muted-foreground hover-elevate rounded px-1 py-0.5 -ml-1 inline-block" data-testid="footer-link-events">
                  イベント一覧
                </Link>
              </li>
              <li>
                <Link href="/discover" className="font-body text-sm text-muted-foreground hover-elevate rounded px-1 py-0.5 -ml-1 inline-block" data-testid="footer-link-discover">
                  AIおすすめ
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold tracking-wider text-foreground mb-3" data-testid="footer-category-request">
              リクエスト
            </h3>
            <ul className="space-y-2">
              <li>
                <Link href="/wishes" className="font-body text-sm text-muted-foreground hover-elevate rounded px-1 py-0.5 -ml-1 inline-block" data-testid="footer-link-wishes">
                  リクエスト一覧
                </Link>
              </li>
            </ul>
          </div>

          {isAuthenticated && (
            <div>
              <h3 className="font-display text-sm font-semibold tracking-wider text-foreground mb-3" data-testid="footer-category-account">
                アカウント
              </h3>
              <ul className="space-y-2">
                <li>
                  <Link href="/mypage" className="font-body text-sm text-muted-foreground hover-elevate rounded px-1 py-0.5 -ml-1 inline-block" data-testid="footer-link-mypage">
                    マイページ
                  </Link>
                </li>
                <li>
                  <Link href="/notifications" className="font-body text-sm text-muted-foreground hover-elevate rounded px-1 py-0.5 -ml-1 inline-block" data-testid="footer-link-notifications">
                    通知
                  </Link>
                </li>
              </ul>
            </div>
          )}

          <div>
            <h3 className="font-display text-sm font-semibold tracking-wider text-foreground mb-3" data-testid="footer-category-about">
              THRESHOLDとは
            </h3>
            <ul className="space-y-2">
              <li>
                <p className="font-body text-xs text-muted-foreground leading-relaxed" data-testid="footer-about-text">
                  参加者が集まるとイベントが実現する、需要成立型のカルチャープラットフォームです。
                </p>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="font-display text-sm tracking-[0.15em] text-foreground" data-testid="footer-brand">
            THRESHOLD
          </p>
          <p className="font-body text-xs text-muted-foreground" data-testid="footer-copyright">
            あなたの「行きたい」が、夜をつくる。
          </p>
        </div>
      </div>
    </footer>
  );
}
