"use client";

import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { CutBoard, CutTitle } from "@/components/river-page/board";
import { Button } from "./button";

type DialogProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** Buttons for the bottom row. */
  actions?: ReactNode;
  error?: string;
  /** Keeps the dialog open while something is being sent. */
  loading?: boolean;
  /** The look of the welcome page. The admin pages keep the plain one. */
  river?: boolean;
};

/** Built on the browser's own dialog, which traps focus and returns it on close. */
export function Dialog({
  open,
  onClose,
  title,
  children,
  actions,
  error,
  loading = false,
  river = false,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const pressedBackdrop = useRef(false);
  const onHiddenPage = useRef(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Going to another page hides this one instead of unmounting it, and an open modal would still
  // block clicks on the new page. Closing it here also tells the parent, through onClose below.
  useLayoutEffect(() => {
    const dialog = ref.current;
    onHiddenPage.current = false;
    return () => {
      onHiddenPage.current = true;
      dialog?.close();
    };
  }, []);

  function requestClose() {
    if (!loading) onClose();
  }

  const closeButton = (
    <Button variant="secondary" iconOnly aria-label="Close" disabled={loading} onClick={requestClose}>
      <svg aria-hidden="true" viewBox="0 0 16 16" className="w-4 stroke-current stroke-3">
        <path d="M2 2l12 12M14 2L2 14" strokeLinecap="round" />
      </svg>
    </Button>
  );

  const body = (
    <>
      <div className="mt-3">{children}</div>
      <div role="alert">
        {error && <p className="mt-4 font-semibold text-ember">{error}</p>}
      </div>
      {actions && <div className="mt-6 flex flex-wrap gap-3">{actions}</div>}
    </>
  );

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-busy={loading || undefined}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        requestClose();
      }}
      onClose={() => {
        // The browser can close the dialog itself, for example on a second Escape.
        if (!open) return;
        if (loading && !onHiddenPage.current) ref.current?.showModal();
        else onClose();
      }}
      onPointerDown={(event) => {
        pressedBackdrop.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        // Dragging from inside, such as to select text, can also end on the backdrop.
        if (event.target === event.currentTarget && pressedBackdrop.current) requestClose();
      }}
      className={
        river
          ? "river-look river-dialog bg-transparent"
          : "m-auto w-[min(36rem,calc(100vw-2rem))] rounded-3xl border-4 border-gold bg-mist text-night backdrop:bg-night/80"
      }
    >
      {river ? (
        <CutBoard tone="paper" className="panel-board">
          <div className="river-dialog-head">
            <h2 id={titleId} className="panel-plate">
              <CutTitle text={title} />
            </h2>
            {closeButton}
          </div>
          {body}
        </CutBoard>
      ) : (
        <div className="p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <h2 id={titleId} className="min-w-0 font-display text-3xl font-black">
              {title}
            </h2>
            {closeButton}
          </div>
          {body}
        </div>
      )}
    </dialog>
  );
}
