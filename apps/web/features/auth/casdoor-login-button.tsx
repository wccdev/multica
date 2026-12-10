"use client";

import { Button } from "@multica/ui/components/ui/button";
import { useConfigStore } from "@multica/core/config";
import {
  createGoogleOAuthState,
  type GoogleOAuthStateMetadata,
} from "@multica/views/auth";
import { useT } from "@multica/views/i18n";

// The OAuth state is the same sessionStorage-bound CSRF token Google uses; the
// prefix only tells /auth/callback which provider issued the code.
const CASDOOR_STATE_PREFIX = "casdoor.";

interface CasdoorLoginButtonProps {
  /** Flow metadata (desktop, next, CLI callback) bound to the OAuth state. */
  statePayload: GoogleOAuthStateMetadata;
  disabled?: boolean;
  /** When true, render the "or" divider above the button. */
  showDivider?: boolean;
}

function buildCasdoorAuthorizeURL(
  endpoint: string,
  clientId: string,
  redirectUri: string,
  state: string,
) {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid profile email",
    state,
  });
  return `${endpoint.replace(/\/+$/, "")}/login/oauth/authorize?${params}`;
}

export function CasdoorLoginButton({
  statePayload,
  disabled = false,
  showDivider = true,
}: CasdoorLoginButtonProps) {
  const { t } = useT("auth");
  const clientId = useConfigStore((s) => s.casdoorClientId);
  const endpoint = useConfigStore((s) => s.casdoorEndpoint);

  if (!clientId || !endpoint) return null;

  const handleClick = () => {
    const redirectUri = `${window.location.origin}/auth/callback`;
    window.location.href = buildCasdoorAuthorizeURL(
      endpoint,
      clientId,
      redirectUri,
      CASDOOR_STATE_PREFIX + createGoogleOAuthState(statePayload),
    );
  };

  return (
    <>
      {showDivider && (
        <div className="relative w-full">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-caption uppercase">
            <span className="bg-card px-2 text-muted-foreground">
              {t(($) => $.signin.divider)}
            </span>
          </div>
        </div>
      )}
      <Button
        type="button"
        variant="outline"
        className="w-full"
        size="lg"
        onClick={handleClick}
        disabled={disabled}
      >
        <img
          src="/casdoor-favicon.svg"
          alt=""
          className="mr-2 h-4 w-4"
        />
        {t(($) => $.signin.casdoor)}
      </Button>
    </>
  );
}

/** Split a callback `state` into its provider and the stored CSRF token. */
export function parseOAuthCallbackState(state: string | null): {
  isCasdoor: boolean;
  state: string | null;
} {
  if (state?.startsWith(CASDOOR_STATE_PREFIX)) {
    return { isCasdoor: true, state: state.slice(CASDOOR_STATE_PREFIX.length) };
  }
  return { isCasdoor: false, state };
}
