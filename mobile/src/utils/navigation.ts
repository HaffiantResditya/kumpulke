interface NavigableRouter {
  canGoBack: () => boolean;
  back: () => void;
  replace: (href: any) => void;
}

/**
 * Navigasi kembali dengan aman, atau arahkan ke rute fallback jika riwayat stack kosong
 * (misalnya setelah halaman Web di-refresh langsung pada sub-rute).
 */
export function safeGoBack(router: NavigableRouter, fallback: string = '/(tabs)') {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace(fallback);
  }
}
