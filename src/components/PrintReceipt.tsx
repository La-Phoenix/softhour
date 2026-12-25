"use client";
export function PrintReceipt() {
  return <button type="button" className="btn-o" onClick={() => window.print()} data-testid="print-receipt">Save or print receipt</button>;
}
