import React, { useState } from 'react';
import { Smartphone, Monitor, Activity, X, ChevronUp, ChevronDown, Sparkles, Vibrate } from 'lucide-react';
import { DeviceInfo, triggerHaptic } from '../lib/deviceDetection.ts';

interface DeviceDebugIndicatorProps {
  device: DeviceInfo;
}

export const DeviceDebugIndicator: React.FC<DeviceDebugIndicatorProps> = ({ device }) => {
  const [expanded, setExpanded] = useState(false);

  if (!device.debugMode) {
    return null;
  }

  const cssMobileMatches = typeof window !== 'undefined' ? window.matchMedia('(max-width: 1023px)').matches : true;
  const cssPhoneMatches = typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)').matches : true;
  const hoverNoneMatches = typeof window !== 'undefined' ? window.matchMedia('(hover: none)').matches : true;

  return (
    <aside
      aria-label="Device Viewport Diagnostic Inspector"
      className="fixed bottom-3 right-3 z-50 max-w-sm font-mono text-[11px] shadow-2xl animate-in fade-in slide-in-from-bottom-2 duration-150"
    >
      <div className="bg-[#0B0F19]/95 border border-red-500/50 rounded-2xl backdrop-blur-md overflow-hidden text-neutral-200">
        {/* Header bar / Pill */}
        <div
          onClick={() => {
            triggerHaptic('light');
            setExpanded(!expanded);
          }}
          className="p-2.5 bg-red-950/40 border-b border-red-900/40 flex items-center justify-between gap-3 cursor-pointer select-none"
        >
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-bold text-white flex items-center gap-1">
              {device.isMobile ? <Smartphone className="w-3.5 h-3.5 text-red-400" /> : <Monitor className="w-3.5 h-3.5 text-sky-400" />}
              <span>{device.screenWidth}px</span>
            </span>
            <span className="text-neutral-400">·</span>
            <span className="text-amber-300">DPR: {device.devicePixelRatio}</span>
            <span className="text-neutral-400">·</span>
            <span className="text-neutral-300 capitalize">{device.viewMode}</span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                device.toggleDebugMode();
              }}
              className="p-1 text-neutral-400 hover:text-white rounded hover:bg-neutral-800 transition-colors"
              title="Close Debug Mode"
            >
              <X className="w-3.5 h-3.5" />
            </button>
            {expanded ? <ChevronDown className="w-3.5 h-3.5 text-neutral-400" /> : <ChevronUp className="w-3.5 h-3.5 text-neutral-400" />}
          </div>
        </div>

        {/* Detailed Inspector Drawer */}
        {expanded && (
          <div className="p-3.5 space-y-3 bg-[#090D16]">
            <div>
              <div className="text-[10px] text-neutral-400 uppercase tracking-wider mb-1">
                Detected Hardware Profile
              </div>
              <div className="p-2 rounded-lg bg-neutral-900/80 border border-neutral-800 space-y-1">
                <div className="flex justify-between">
                  <span className="text-neutral-400">Model:</span>
                  <span className="text-white font-semibold">{device.deviceModel}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-400">Viewport:</span>
                  <span className="text-emerald-400">{device.screenWidth} × {device.screenHeight} px</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-400">Device Pixel Ratio:</span>
                  <span className="text-amber-300">{device.devicePixelRatio}x (Retina)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-400">Touch Support:</span>
                  <span className="text-sky-300">{device.hasTouch ? 'Yes (Mobile Touch)' : 'No (Mouse Pointer)'}</span>
                </div>
              </div>
            </div>

            <div>
              <div className="text-[10px] text-neutral-400 uppercase tracking-wider mb-1">
                Active CSS Media Queries
              </div>
              <div className="p-2 rounded-lg bg-neutral-900/80 border border-neutral-800 space-y-1 text-[10px]">
                <div className="flex justify-between">
                  <span>max-width: 1023px (Mobile Layout):</span>
                  <span className={cssMobileMatches ? 'text-emerald-400 font-bold' : 'text-neutral-500'}>
                    {cssMobileMatches ? 'MATCHED' : 'FALSE'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>max-width: 639px (Phone / iPhone 8):</span>
                  <span className={cssPhoneMatches ? 'text-emerald-400 font-bold' : 'text-neutral-500'}>
                    {cssPhoneMatches ? 'MATCHED' : 'FALSE'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>hover: none (Touchscreen):</span>
                  <span className={hoverNoneMatches ? 'text-emerald-400 font-bold' : 'text-neutral-500'}>
                    {hoverNoneMatches ? 'MATCHED' : 'FALSE'}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-1 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('success');
                }}
                className="flex-1 py-1.5 px-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer border border-neutral-700"
              >
                <Activity className="w-3 h-3 text-emerald-400" />
                <span>Test Haptic</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  device.toggleViewMode();
                }}
                className="flex-1 py-1.5 px-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-[10px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {device.viewMode === 'mobile' ? (
                  <>
                    <Monitor className="w-3 h-3" />
                    <span>To Desktop</span>
                  </>
                ) : (
                  <>
                    <Smartphone className="w-3 h-3" />
                    <span>To Mobile</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
