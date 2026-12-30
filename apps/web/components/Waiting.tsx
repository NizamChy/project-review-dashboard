"use client";

import { useEffect, useState } from "react";

/** Says that something is loading, and why when it takes long. */
export function Waiting({ children = "Loading…" }: { children?: React.ReactNode }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <p role="status" className="text-ink-soft">
      {slow ? "The server was asleep and is waking up. This can take a minute." : children}
    </p>
  );
}
