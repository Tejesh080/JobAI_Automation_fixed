import { Link } from "react-router";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

function getOAuthUrl() {
  const kimiAuthUrl = import.meta.env.VITE_KIMI_AUTH_URL;
  const appID = import.meta.env.VITE_APP_ID;
  const redirectUri = `${window.location.origin}/api/oauth/callback`;
  const state = btoa(redirectUri);

  const url = new URL(`${kimiAuthUrl}/api/oauth/authorize`);
  url.searchParams.set("client_id", appID);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "profile");
  url.searchParams.set("state", state);

  return url.toString();
}

// Kimi OAuth only works if this app is registered on Kimi's Open Platform
// (real VITE_KIMI_AUTH_URL / VITE_APP_ID). Everything else in this app runs
// fully without login, so when those aren't configured we skip straight in
// rather than showing a sign-in button that goes nowhere.
function isKimiOAuthConfigured() {
  const kimiAuthUrl = import.meta.env.VITE_KIMI_AUTH_URL as string | undefined;
  const appID = import.meta.env.VITE_APP_ID as string | undefined;
  return Boolean(kimiAuthUrl && appID && !kimiAuthUrl.includes("auth.kimi.com"));
}

export default function Login() {
  const kimiConfigured = isKimiOAuthConfigured();

  return (
    <div className="min-h-screen flex items-center justify-center">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle>Welcome</CardTitle>
          {!kimiConfigured && (
            <CardDescription>
              This tool runs single-user with no login required.
            </CardDescription>
          )}
        </CardHeader>
        <CardContent className="space-y-3">
          {kimiConfigured ? (
            <Button
              className="w-full"
              size="lg"
              onClick={() => {
                window.location.href = getOAuthUrl();
              }}
            >
              Sign in with Kimi
            </Button>
          ) : (
            <Button className="w-full" size="lg" asChild>
              <Link to="/">Continue to dashboard</Link>
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
