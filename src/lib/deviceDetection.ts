import { useState, useEffect } from 'react';

export interface DeviceInfo {
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isIPhone: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  isSmallScreen: boolean; // e.g. iPhone 8, SE, screen width <= 380px
  deviceModel: string;
  screenWidth: number;
  screenHeight: number;
  devicePixelRatio: number;
  orientation: 'portrait' | 'landscape';
  hasTouch: boolean;
  viewMode: 'mobile' | 'desktop';
  setViewMode: (mode: 'mobile' | 'desktop') => void;
  toggleViewMode: () => void;
  debugMode: boolean;
  setDebugMode: (debug: boolean) => void;
  toggleDebugMode: () => void;
}

const VIEW_MODE_STORAGE_KEY = 'nairahelp_admin_view_mode';
const DEBUG_STORAGE_KEY = 'nairahelp_debug_device';

/**
 * Lightweight haptic feedback trigger using window.navigator.vibrate
 * Safe on devices without vibration support (e.g. iOS Safari ignores or gracefully no-ops)
 */
export function triggerHaptic(type: 'light' | 'medium' | 'heavy' | 'success' = 'light') {
  if (typeof window === 'undefined' || !window.navigator || typeof window.navigator.vibrate !== 'function') {
    return;
  }
  try {
    switch (type) {
      case 'light':
        window.navigator.vibrate(12);
        break;
      case 'medium':
        window.navigator.vibrate(28);
        break;
      case 'heavy':
        window.navigator.vibrate(45);
        break;
      case 'success':
        window.navigator.vibrate([15, 35, 20]);
        break;
    }
  } catch {
    // Graceful no-op
  }
}

/**
 * Detect device characteristics based on User-Agent, screen width, and touch support.
 */
export function getDeviceInfo(): Omit<DeviceInfo, 'viewMode' | 'setViewMode' | 'toggleViewMode' | 'debugMode' | 'setDebugMode' | 'toggleDebugMode'> {
  if (typeof window === 'undefined') {
    return {
      isMobile: false,
      isTablet: false,
      isDesktop: true,
      isIPhone: false,
      isIOS: false,
      isAndroid: false,
      isSmallScreen: false,
      deviceModel: 'Desktop Workstation',
      screenWidth: 1440,
      screenHeight: 900,
      devicePixelRatio: 1,
      orientation: 'landscape',
      hasTouch: false,
    };
  }

  const ua = navigator.userAgent || '';
  const screenWidth = window.innerWidth;
  const screenHeight = window.innerHeight;
  const devicePixelRatio = Number((window.devicePixelRatio || 1).toFixed(2));
  const orientation = screenWidth > screenHeight ? 'landscape' : 'portrait';

  const isIPhone = /iPhone/i.test(ua);
  const isIPad =
    /iPad/i.test(ua) ||
    (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);
  const isIOS = isIPhone || isIPad || /iPod/i.test(ua);
  const isAndroid = /Android/i.test(ua);
  const hasTouch =
    'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;

  const isSmallScreen = screenWidth <= 380;
  // If user agent is mobile/iPhone OR viewport width < 1024, classify as mobile
  const isMobile = screenWidth < 1024 || isIPhone || (isAndroid && screenWidth < 768);
  const isTablet = (isIPad || (isAndroid && screenWidth >= 768)) && screenWidth < 1200;
  const isDesktop = !isMobile && !isTablet;

  // Specific model heuristic for friendly UI display
  let deviceModel = 'Desktop Browser';
  if (isIPhone) {
    if (screenWidth <= 375) {
      deviceModel = 'Apple iPhone 8 / SE (375px)';
    } else if (screenWidth <= 393) {
      deviceModel = 'Apple iPhone 12/13/14 (390px)';
    } else if (screenWidth <= 430) {
      deviceModel = 'Apple iPhone Pro Max / Plus (430px)';
    } else {
      deviceModel = 'Apple iPhone (iOS Safari)';
    }
  } else if (isIPad) {
    deviceModel = 'Apple iPad (Tablet)';
  } else if (isAndroid) {
    deviceModel = screenWidth <= 412 ? 'Android Smartphone' : 'Android Tablet';
  } else if (isMobile) {
    deviceModel = `Mobile Device (${screenWidth}px)`;
  }

  return {
    isMobile,
    isTablet,
    isDesktop,
    isIPhone,
    isIOS,
    isAndroid,
    isSmallScreen,
    deviceModel,
    screenWidth,
    screenHeight,
    devicePixelRatio,
    orientation,
    hasTouch,
  };
}

/**
 * Log device diagnosis in console for real-time debugging of media query triggers
 */
function logDeviceDiagnosis(info: ReturnType<typeof getDeviceInfo>, viewMode: string) {
  if (typeof window === 'undefined') return;
  const cssMatchesMobile = window.matchMedia('(max-width: 1023px)').matches;
  const cssMatchesPhone = window.matchMedia('(max-width: 639px)').matches;
  console.info(
    `%c[Device Diagnosis]%c ${info.deviceModel} | Viewport: ${info.screenWidth}x${info.screenHeight}px | DPR: ${info.devicePixelRatio} | CSS Mobile (<1024px): ${cssMatchesMobile} | CSS Phone (<640px): ${cssMatchesPhone} | ViewMode: ${viewMode} | Touch: ${info.hasTouch}`,
    'background: #DC2626; color: white; padding: 2px 6px; border-radius: 4px; font-weight: bold;',
    'color: #94A3B8; font-weight: normal;'
  );
}

/**
 * Custom React hook for dynamic device recognition, haptic triggers, and view mode management
 */
export function useDevice(): DeviceInfo {
  const [device, setDevice] = useState(() => getDeviceInfo());
  const [viewMode, setViewModeState] = useState<'mobile' | 'desktop'>(() => {
    if (typeof window === 'undefined') return 'desktop';
    const saved = localStorage.getItem(VIEW_MODE_STORAGE_KEY);
    if (saved === 'mobile' || saved === 'desktop') return saved;
    // Default to 'mobile' on mobile devices like iPhone 8
    const initialDevice = getDeviceInfo();
    return initialDevice.isMobile ? 'mobile' : 'desktop';
  });

  const [debugMode, setDebugModeState] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('debug') === 'device' || urlParams.get('debug') === '1') return true;
    return localStorage.getItem(DEBUG_STORAGE_KEY) === 'true';
  });

  useEffect(() => {
    logDeviceDiagnosis(device, viewMode);

    const handleResize = () => {
      const updated = getDeviceInfo();
      setDevice(updated);
      logDeviceDiagnosis(updated, viewMode);
      // Auto-switch to mobile if window resized below 1024 without manual override
      const savedOverride = localStorage.getItem(VIEW_MODE_STORAGE_KEY);
      if (!savedOverride) {
        setViewModeState(updated.isMobile ? 'mobile' : 'desktop');
      }
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, [viewMode]);

  const setViewMode = (mode: 'mobile' | 'desktop') => {
    triggerHaptic('light');
    setViewModeState(mode);
    try {
      localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
    } catch {}
  };

  const toggleViewMode = () => {
    triggerHaptic('medium');
    setViewMode(viewMode === 'mobile' ? 'desktop' : 'mobile');
  };

  const setDebugMode = (dbg: boolean) => {
    triggerHaptic('light');
    setDebugModeState(dbg);
    try {
      localStorage.setItem(DEBUG_STORAGE_KEY, String(dbg));
    } catch {}
  };

  const toggleDebugMode = () => {
    triggerHaptic('medium');
    setDebugMode(!debugMode);
  };

  return {
    ...device,
    viewMode,
    setViewMode,
    toggleViewMode,
    debugMode,
    setDebugMode,
    toggleDebugMode,
  };
}
