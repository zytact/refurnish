import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import { T, useMessages } from "gt-react";
import { tickTextContent } from "~/lib/tickTextContent";
import { turnOnTimer } from "~/lib/visibleAnimation";
import { formatWorkingTimerNow } from "./TimelineWorkGroupRows.logic";
import "./ComposerActivityPill.css";

const spin = (element: HTMLElement | null) => turnOnTimer(element, 1450);

function ActivitySpinner() {
  return (
    <span ref={spin} aria-hidden data-activity="spark">
      {Array.from({ length: 10 }, (_, i) => (
        <i key={i} style={{ transform: `rotate(${i * 36}deg)`, opacity: 0.22 + i * 0.086 }} />
      ))}
    </span>
  );
}

export function ComposerActivityPill({
  createdAt,
  environmentId,
  onOpen,
}: {
  createdAt: string | null;
  environmentId: EnvironmentId;
  onOpen: () => void;
}) {
  const m = useMessages();
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-full mb-2 flex justify-center">
      <button
        type="button"
        className="pointer-events-auto inline-flex min-h-8 items-center gap-2 rounded-full border border-border/70 bg-background px-4 text-xs font-medium text-foreground/80 shadow-sm hover:bg-accent"
        onClick={onOpen}
      >
        <ActivitySpinner />
        <T>Working</T>
        {createdAt && (
          <span
            className="tabular-nums text-muted-foreground"
            ref={tickTextContent(() => formatWorkingTimerNow(createdAt, environmentId, m), true)}
          />
        )}
      </button>
    </div>
  );
}
