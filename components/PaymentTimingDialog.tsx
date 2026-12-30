"use client";

import { useEffect, useRef } from "react";
import styles from "./PaymentTimingDialog.module.css";

export default function PaymentTimingDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog ref={ref} className={styles.dialog} aria-labelledby="payment-timing-title"
      aria-describedby="payment-timing-description" onClose={onClose}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className={styles.content}>
        <h2 id="payment-timing-title" className={styles.title}>Payment</h2>
        <p id="payment-timing-description" className={styles.description}>Payments are only allowed between 10:00 AM and 11:00 AM IST.</p>
        <button type="button" className={styles.action} onClick={onClose}>Got it</button>
      </div>
    </dialog>
  );
}
