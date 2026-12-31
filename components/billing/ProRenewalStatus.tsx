"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import type { ProRenewal } from "@/services/billing/proSubscription";
import { useState } from "react";
import { toast } from "sonner";

const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" });

export function ProRenewalStatus({ initial }: { initial: ProRenewal }) {
  const [renewal, setRenewal] = useState(initial);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const date = dateFormat.format(new Date(renewal.endsAt));

  async function cancel() {
    setBusy(true);
    try {
      const response = await fetch("/api/payments/razorpay/cancel", { method: "POST" });
      const payload = (await response.json()) as ProRenewal & { error?: string };
      if (!response.ok) {
        throw new Error(payload.error ?? "Could not cancel. Try again.");
      }
      setRenewal(payload);
      setOpen(false);
      toast.success("Auto-renew cancelled");
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!renewal.renews) {
    return <p className="text-sm text-muted-foreground">Pro lasts until {date}. It will not renew.</p>;
  }
  return (
    <div className="flex flex-col items-start gap-2">
      <p className="text-sm text-muted-foreground">Renews on {date}.</p>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger render={<Button type="button" variant="outline" size="sm" />}>
          Cancel auto-renew
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel auto-renew?</DialogTitle>
            <DialogDescription>
              You keep Pro until {date} and will not be charged again. To renew after that, you
              subscribe again.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>Keep Pro</DialogClose>
            <Button type="button" variant="destructive" disabled={busy} onClick={cancel}>
              {busy ? <Spinner data-icon="inline-start" /> : null}
              Cancel auto-renew
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
