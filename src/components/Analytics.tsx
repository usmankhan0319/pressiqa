"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect, useRef } from "react";
import { captureFirstTouch } from "@/lib/attribution";

/**
 * First-party, cookie-less page view beacon → POST /api/v1/analytics/pageview {path, referrer}.
 * Fires once per route change; respects Do Not Track; never blocks navigation.
 */
export function PageviewBeacon() {
  const pathname = usePathname();
  const last = useRef<string | null>(null);

  useEffect(() => {
    // Remember first-touch lead attribution (UTM, referrer, landing page) for the session's forms.
    captureFirstTouch();
    if (!pathname || last.current === pathname) return;
    const nav = navigator as Navigator & { msDoNotTrack?: string };
    if (nav.doNotTrack === "1" || nav.msDoNotTrack === "1") return;
    const referrer = last.current ? window.location.origin + last.current : document.referrer || undefined;
    last.current = pathname;
    const body = JSON.stringify({ path: pathname.slice(0, 300), ...(referrer ? { referrer: referrer.slice(0, 300) } : {}) });
    const url = "/api/v1/analytics/pageview/";
    // fetch keepalive with credentials omitted: the beacon never carries cookies.
    if (typeof fetch === "function") {
      fetch(url, { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true, credentials: "omit" }).catch(() => {});
    } else {
      navigator.sendBeacon?.(url, new Blob([body], { type: "application/json" }));
    }
  }, [pathname]);

  return null;
}

/**
 * Optional GA4 / Microsoft Clarity, loaded only when their IDs are set in Admin → Settings → Analytics.
 * IDs are validated server-side (src/lib/content.ts) before they reach this component.
 */
export function ThirdPartyAnalytics({ ga4Id, clarityId }: { ga4Id: string | null; clarityId: string | null }) {
  return (
    <>
      {ga4Id && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga4Id}`} strategy="afterInteractive" />
          <Script id="ga4" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${ga4Id}');`}
          </Script>
        </>
      )}
      {clarityId && (
        <Script id="clarity" strategy="afterInteractive">
          {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${clarityId}");`}
        </Script>
      )}
    </>
  );
}
