"use client";

import { useEffect } from "react";

interface ClientRedirectProps {
  to: string;
  delayMs?: number;
}

export default function ClientRedirect({ to, delayMs = 0 }: ClientRedirectProps) {
  useEffect(() => {
    const handle = window.setTimeout(() => {
      window.location.href = to;
    }, delayMs);
    return () => window.clearTimeout(handle);
  }, [to, delayMs]);

  return null;
}
