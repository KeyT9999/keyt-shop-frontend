import { useCallback, useEffect, useRef, useState } from 'react';

interface BeforeInstallPromptEventLike extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface NavigatorWithInstall extends Navigator {
  install?: () => Promise<void>;
}

/**
 * Progressive-enhancement PWA installation hook following Modern Web Guidance:
 * prefers Web Install API (`navigator.install()`) when supported, falls back to
 * `beforeinstallprompt`, and stays hidden if neither mechanism is available.
 */
export function usePwaInstall() {
  const supportsWebInstall =
    typeof navigator !== 'undefined' &&
    typeof (navigator as NavigatorWithInstall).install === 'function';

  const deferredPromptRef = useRef<BeforeInstallPromptEventLike | null>(null);
  const [canInstall, setCanInstall] = useState<boolean>(supportsWebInstall);
  const [isInstalling, setIsInstalling] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isStandalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
    if (isStandalone) {
      setCanInstall(false);
      return;
    }

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      deferredPromptRef.current = event as BeforeInstallPromptEventLike;
      if (!supportsWebInstall) {
        setCanInstall(true);
      }
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, [supportsWebInstall]);

  const triggerInstall = useCallback(async () => {
    if (isInstalling) return;
    setIsInstalling(true);
    try {
      const nav = navigator as NavigatorWithInstall;
      if (supportsWebInstall && nav.install) {
        await nav.install();
        setStatusMessage('Đã cài đặt hoặc mở ứng dụng KeyT Gym.');
        setCanInstall(false);
      } else if (deferredPromptRef.current) {
        const promptEvent = deferredPromptRef.current;
        deferredPromptRef.current = null;
        await promptEvent.prompt();
        const { outcome } = await promptEvent.userChoice;
        setStatusMessage(
          outcome === 'accepted'
            ? 'Đã thêm KeyT Gym vào màn hình chính!'
            : 'Đã hủy cài đặt. Bạn có thể thử lại bất cứ lúc nào.'
        );
        if (!deferredPromptRef.current) {
          setCanInstall(false);
        }
      }
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'AbortError') {
        setStatusMessage('Đã hủy cài đặt.');
      } else {
        setStatusMessage('Không thể mở hộp thoại cài đặt trên trình duyệt này.');
      }
    } finally {
      setIsInstalling(false);
    }
  }, [isInstalling, supportsWebInstall]);

  return { canInstall, isInstalling, statusMessage, triggerInstall };
}
