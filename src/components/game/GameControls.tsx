"use client";

import { IconButton } from "@/components/ui/controls";

export interface ControlAction {
  id: string;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  tooltip?: string;
}

export function GameControls({ actions, layout }: { actions: ControlAction[]; layout: "grid" | "row" }) {
  if (layout === "row") {
    return (
      <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 py-0.5" role="toolbar" aria-label="Controles de partida">
        {actions.map((a) => (
          <IconButton
            key={a.id}
            label={a.label}
            title={a.tooltip ?? a.label}
            icon={a.icon}
            onClick={a.onClick}
            disabled={a.disabled}
            active={a.active}
            showLabel
            className="min-w-[4.25rem] shrink-0"
          />
        ))}
      </div>
    );
  }
  return (
    <div className="grid grid-cols-4 gap-1.5" role="toolbar" aria-label="Controles de partida">
      {actions.map((a) => (
        <IconButton
          key={a.id}
          label={a.label}
          title={a.tooltip ?? a.label}
          icon={a.icon}
          onClick={a.onClick}
          disabled={a.disabled}
          active={a.active}
          showLabel
          className="h-[3.6rem]"
        />
      ))}
    </div>
  );
}
