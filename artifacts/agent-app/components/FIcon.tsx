import React from "react";
import Svg, {
  Circle,
  Line,
  Path,
  Polyline,
  Rect,
} from "react-native-svg";

interface FIconProps {
  name: string;
  size?: number;
  color?: string;
  style?: object;
}

export function FIcon({ name, size = 24, color = "#000", style }: FIconProps) {
  const p = {
    stroke: color,
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    fill: "none",
  };

  function renderPaths() {
    switch (name) {
      case "alert-circle":
        return (
          <>
            <Circle cx="12" cy="12" r="10" {...p} />
            <Line x1="12" y1="8" x2="12" y2="12" {...p} />
            <Line x1="12" y1="16" x2="12.01" y2="16" {...p} />
          </>
        );
      case "alert-triangle":
        return (
          <>
            <Path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" {...p} />
            <Line x1="12" y1="9" x2="12" y2="13" {...p} />
            <Line x1="12" y1="17" x2="12.01" y2="17" {...p} />
          </>
        );
      case "arrow-left":
        return (
          <>
            <Line x1="19" y1="12" x2="5" y2="12" {...p} />
            <Polyline points="12 19 5 12 12 5" {...p} />
          </>
        );
      case "at-sign":
        return (
          <>
            <Circle cx="12" cy="12" r="4" {...p} />
            <Path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.92 7.94" {...p} />
          </>
        );
      case "calendar":
        return (
          <>
            <Rect x="3" y="4" width="18" height="18" rx="2" ry="2" {...p} />
            <Line x1="16" y1="2" x2="16" y2="6" {...p} />
            <Line x1="8" y1="2" x2="8" y2="6" {...p} />
            <Line x1="3" y1="10" x2="21" y2="10" {...p} />
          </>
        );
      case "check-circle":
        return (
          <>
            <Path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" {...p} />
            <Polyline points="22 4 12 14.01 9 11.01" {...p} />
          </>
        );
      case "chevron-right":
        return <Polyline points="9 18 15 12 9 6" {...p} />;
      case "clock":
        return (
          <>
            <Circle cx="12" cy="12" r="10" {...p} />
            <Polyline points="12 6 12 12 16 14" {...p} />
          </>
        );
      case "credit-card":
        return (
          <>
            <Rect x="1" y="4" width="22" height="16" rx="2" ry="2" {...p} />
            <Line x1="1" y1="10" x2="23" y2="10" {...p} />
          </>
        );
      case "dollar-sign":
        return (
          <>
            <Line x1="12" y1="1" x2="12" y2="23" {...p} />
            <Path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" {...p} />
          </>
        );
      case "grid":
        return (
          <>
            <Rect x="3" y="3" width="7" height="7" {...p} />
            <Rect x="14" y="3" width="7" height="7" {...p} />
            <Rect x="14" y="14" width="7" height="7" {...p} />
            <Rect x="3" y="14" width="7" height="7" {...p} />
          </>
        );
      case "home":
        return (
          <>
            <Path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" {...p} />
            <Polyline points="9 22 9 12 15 12 15 22" {...p} />
          </>
        );
      case "inbox":
        return (
          <>
            <Polyline points="22 12 16 12 14 15 10 15 8 12 2 12" {...p} />
            <Path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" {...p} />
          </>
        );
      case "info":
        return (
          <>
            <Circle cx="12" cy="12" r="10" {...p} />
            <Line x1="12" y1="16" x2="12" y2="12" {...p} />
            <Line x1="12" y1="8" x2="12.01" y2="8" {...p} />
          </>
        );
      case "lock":
        return (
          <>
            <Rect x="3" y="11" width="18" height="11" rx="2" ry="2" {...p} />
            <Path d="M7 11V7a5 5 0 0 1 10 0v4" {...p} />
          </>
        );
      case "log-out":
        return (
          <>
            <Path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" {...p} />
            <Polyline points="16 17 21 12 16 7" {...p} />
            <Line x1="21" y1="12" x2="9" y2="12" {...p} />
          </>
        );
      case "map-pin":
        return (
          <>
            <Path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" {...p} />
            <Circle cx="12" cy="10" r="3" {...p} />
          </>
        );
      case "message-circle":
        return (
          <Path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" {...p} />
        );
      case "message-square":
        return (
          <Path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" {...p} />
        );
      case "phone":
        return (
          <Path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.95 16a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.77 5h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L7.91 12.1a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 20z" {...p} />
        );
      case "phone-call":
        return (
          <Path d="M15.05 5A5 5 0 0 1 19 8.95M15.05 1A9 9 0 0 1 23 8.94m-1 7.98v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.95 16a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.77 5h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L7.91 12.1a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 20z" {...p} />
        );
      case "search":
        return (
          <>
            <Circle cx="11" cy="11" r="8" {...p} />
            <Line x1="21" y1="21" x2="16.65" y2="16.65" {...p} />
          </>
        );
      case "shield":
        return (
          <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" {...p} />
        );
      case "smartphone":
        return (
          <>
            <Rect x="5" y="2" width="14" height="20" rx="2" ry="2" {...p} />
            <Line x1="12" y1="18" x2="12.01" y2="18" {...p} />
          </>
        );
      case "tag":
        return (
          <>
            <Path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" {...p} />
            <Line x1="7" y1="7" x2="7.01" y2="7" {...p} />
          </>
        );
      case "user":
        return (
          <>
            <Path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" {...p} />
            <Circle cx="12" cy="7" r="4" {...p} />
          </>
        );
      case "user-check":
        return (
          <>
            <Path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" {...p} />
            <Circle cx="8.5" cy="7" r="4" {...p} />
            <Polyline points="17 11 19 13 23 9" {...p} />
          </>
        );
      case "user-x":
        return (
          <>
            <Path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" {...p} />
            <Circle cx="8.5" cy="7" r="4" {...p} />
            <Line x1="18" y1="8" x2="23" y2="13" {...p} />
            <Line x1="23" y1="8" x2="18" y2="13" {...p} />
          </>
        );
      case "users":
        return (
          <>
            <Path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" {...p} />
            <Circle cx="9" cy="7" r="4" {...p} />
            <Path d="M23 21v-2a4 4 0 0 0-3-3.87" {...p} />
            <Path d="M16 3.13a4 4 0 0 1 0 7.75" {...p} />
          </>
        );
      case "eye":
        return (
          <>
            <Path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" {...p} />
            <Circle cx="12" cy="12" r="3" {...p} />
          </>
        );
      case "eye-off":
        return (
          <>
            <Path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" {...p} />
            <Line x1="1" y1="1" x2="23" y2="23" {...p} />
          </>
        );
      case "file-text":
        return (
          <>
            <Path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" {...p} />
            <Polyline points="14 2 14 8 20 8" {...p} />
            <Line x1="16" y1="13" x2="8" y2="13" {...p} />
            <Line x1="16" y1="17" x2="8" y2="17" {...p} />
            <Polyline points="10 9 9 9 8 9" {...p} />
          </>
        );
      case "globe":
        return (
          <>
            <Circle cx="12" cy="12" r="10" {...p} />
            <Line x1="2" y1="12" x2="22" y2="12" {...p} />
            <Path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" {...p} />
          </>
        );
      case "mail":
        return (
          <>
            <Path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" {...p} />
            <Polyline points="22,6 12,13 2,6" {...p} />
          </>
        );
      case "x":
        return (
          <>
            <Line x1="18" y1="6" x2="6" y2="18" {...p} />
            <Line x1="6" y1="6" x2="18" y2="18" {...p} />
          </>
        );
      default:
        return null;
    }
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" style={style}>
      {renderPaths()}
    </Svg>
  );
}
