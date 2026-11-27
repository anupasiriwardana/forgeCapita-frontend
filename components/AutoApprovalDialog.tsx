"use client";

import { Dialog, DialogContent } from "@/components/ui/Dialog";
import { Spinner } from "@/components/ui/Spinner";

/** Minimum time the auto-approval dialog stays open, so the notice can be read. */
export const AUTO_APPROVAL_MIN_MS = 3000;

/** Resolves after `ms` milliseconds (paired with a request in Promise.all). */
export function minDelay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/** Non-dismissible notice shown while a submission is auto-approved (FOUNDER_APPROVAL=AUTO, testing). */
export function AutoApprovalDialog({ open }: { open: boolean }): React.ReactElement {
  return (
    <Dialog open={open}>
      <DialogContent
        title="Auto-approval is on"
        description="ForgeCapita has enabled automatic approval for testing, so this skips manual review."
        preventDismiss
        hideClose
      >
        <div role="status" style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 14 }}>
          <Spinner size={18} />
          <span>Approving...</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
