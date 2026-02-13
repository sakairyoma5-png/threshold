import { Button } from "@/components/ui/button";
import { Link } from "wouter";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background">
      <div className="text-center space-y-4 px-4">
        <h1 className="font-display text-6xl font-bold tracking-wider text-foreground">404</h1>
        <p className="font-display text-lg text-muted-foreground tracking-wide">
          この夜は、まだ存在しない。
        </p>
        <Link href="/">
          <Button variant="outline" data-testid="link-back-home" className="mt-4">
            ホームに戻る
          </Button>
        </Link>
      </div>
    </div>
  );
}
