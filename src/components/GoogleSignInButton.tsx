import { useEffect, useRef, useState } from 'react';

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleIdentityAccounts {
  id: {
    initialize: (config: {
      client_id: string;
      callback: (response: GoogleCredentialResponse) => void;
      ux_mode?: 'popup' | 'redirect';
      context?: 'signin' | 'signup' | 'use';
    }) => void;
    renderButton: (
      parent: HTMLElement,
      options: {
        theme?: 'outline' | 'filled_blue' | 'filled_black';
        size?: 'large' | 'medium' | 'small';
        shape?: 'rectangular' | 'pill' | 'circle' | 'square';
        text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
        logo_alignment?: 'left' | 'center';
        width?: number;
      }
    ) => void;
  };
}

declare global {
  interface Window {
    google?: {
      accounts?: GoogleIdentityAccounts;
    };
  }
}

let gsiLoadPromise: Promise<void> | null = null;

function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window unavailable.'));
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }
  if (gsiLoadPromise) {
    return gsiLoadPromise;
  }
  gsiLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Could not load Google Sign-In.')), {
        once: true,
      });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gsiLoadPromise = null;
      reject(new Error('Could not load Google Sign-In.'));
    };
    document.head.appendChild(script);
  });
  return gsiLoadPromise;
}

interface GoogleSignInButtonProps {
  clientId: string;
  context: 'signin' | 'signup';
  disabled?: boolean;
  onCredential: (credential: string) => void;
  onError: (message: string) => void;
}

export default function GoogleSignInButton({
  clientId,
  context,
  disabled = false,
  onCredential,
  onError,
}: GoogleSignInButtonProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onCredentialRef = useRef(onCredential);
  const onErrorRef = useRef(onError);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    onCredentialRef.current = onCredential;
    onErrorRef.current = onError;
  }, [onCredential, onError]);

  useEffect(() => {
    let active = true;
    if (!clientId) return;

    loadGoogleIdentityScript()
      .then(() => {
        if (!active || !containerRef.current || !window.google?.accounts?.id) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          ux_mode: 'popup',
          context,
          callback: (response) => {
            if (response?.credential) {
              onCredentialRef.current(response.credential);
            } else {
              onErrorRef.current('Google sign-in did not return a credential. Please try again.');
            }
          },
        });
        containerRef.current.innerHTML = '';
        const targetWidth = Math.min(360, Math.max(240, containerRef.current.clientWidth || 320));
        window.google.accounts.id.renderButton(containerRef.current, {
          theme: 'outline',
          size: 'large',
          shape: 'rectangular',
          text: context === 'signup' ? 'signup_with' : 'continue_with',
          logo_alignment: 'left',
          width: targetWidth,
        });
        setReady(true);
      })
      .catch(() => {
        if (active) {
          onErrorRef.current('Google Sign-In could not load. Check your connection or ad blocker.');
        }
      });

    return () => {
      active = false;
    };
  }, [clientId, context]);

  return (
    <div className={disabled ? 'opacity-60 pointer-events-none' : ''}>
      <div
        ref={containerRef}
        className={`w-full flex justify-center min-h-[40px] ${ready ? '' : 'items-center'}`}
      >
        {!ready && (
          <div className="w-full h-10 rounded-md border border-[#E5E2DC] bg-[#FAF9F6] flex items-center justify-center text-xs text-[#6B625B]">
            Loading Google Sign-In...
          </div>
        )}
      </div>
    </div>
  );
}
