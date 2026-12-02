"use client";
import { useState } from "react";

/* ---------------------------------------------------------------------------
   TOOLS/ — MONEY.XLS

   A margin and an invoice, because a folio with a font in it is still a business.
   Both take a currency symbol and both keep four decimals, so a quote and the
   invoice that follows it do not disagree by a hundredth.

   The margin is the simple one: (price - cost) / price. The invoice adds tax
   after the discount, which is the order every invoice uses and the wrong order
   costs a client.
   --------------------------------------------------------------------------- */

const round = (value) => Math.round(value * 10000) / 10000;

export default function ToolMoney({ say }) {
  const [currency, setCurrency] = useState("₱");
  const [cost, setCost] = useState("1200");
  const [price, setPrice] = useState("4000");
  const [units, setUnits] = useState("1");
  const [rate, setRate] = useState("1500");
  const [discount, setDiscount] = useState("0");
  const [tax, setTax] = useState("12");
  const [copied, setCopied] = useState("");

  const c = Number(cost) || 0;
  const p = Number(price) || 0;
  const profit = p - c;
  const margin = p > 0 ? (profit / p) * 100 : null;
  const markup = c > 0 ? (profit / c) * 100 : null;

  const quantity = Number(units) || 0;
  const subtotal = (Number(rate) || 0) * quantity;
  const discounted = subtotal * (1 - (Number(discount) || 0) / 100);
  const taxed = discounted * (1 + (Number(tax) || 0) / 100);
  const invoice = [
    `Rate      ${currency}${round(Number(rate) || 0)}`,
    `Units     ${quantity}`,
    `Subtotal  ${currency}${round(subtotal)}`,
    `Discount  ${Number(discount) || 0}% → ${currency}${round(discounted)}`,
    `Tax       ${Number(tax) || 0}% → ${currency}${round(taxed)}`,
    `Total     ${currency}${round(taxed)}`,
  ].join("\n");

  const copy = async (value, which) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(which);
      setTimeout(() => setCopied(""), 1400);
    } catch {
      setCopied("no-clipboard");
    }
  };

  return (
    <div className="px-game tool">
      <div className="specs-head">
        <span className="specs-led" aria-hidden="true" />
        <b>MONEY.XLS</b>
        <span>margin and invoice</span>
      </div>

      <label className="tool-label" htmlFor="tool-money-currency">Currency</label>
      <input
        id="tool-money-currency"
        className="tool-input tool-input-short"
        value={currency}
        onChange={(event) => setCurrency(event.target.value)}
        maxLength={3}
      />

      <div className="tool-block">
        <p className="tool-label">Margin</p>
        <div className="tool-row">
          <label className="tool-field">
            <span>Cost</span>
            <input className="tool-input" value={cost} onChange={(event) => setCost(event.target.value)} inputMode="decimal" />
          </label>
          <label className="tool-field">
            <span>Price</span>
            <input className="tool-input" value={price} onChange={(event) => setPrice(event.target.value)} inputMode="decimal" />
          </label>
        </div>
        <dl className="tool-grid">
          <div><dt>Profit</dt><dd>{currency}{round(profit)}</dd></div>
          <div><dt>Margin</dt><dd>{margin === null ? "-" : `${round(margin)}%`}</dd></div>
          <div><dt>Markup</dt><dd>{markup === null ? "-" : `${round(markup)}%`}</dd></div>
        </dl>
        <p className="tool-note">
          A margin over a price and a markup over a cost are not the same
          number, and a client who hears one means the other.
        </p>
      </div>

      <div className="tool-block">
        <p className="tool-label">Invoice</p>
        <div className="tool-row">
          <label className="tool-field">
            <span>Rate</span>
            <input className="tool-input" value={rate} onChange={(event) => setRate(event.target.value)} inputMode="decimal" />
          </label>
          <label className="tool-field">
            <span>Units</span>
            <input className="tool-input" value={units} onChange={(event) => setUnits(event.target.value)} inputMode="decimal" />
          </label>
          <label className="tool-field">
            <span>Discount %</span>
            <input className="tool-input" value={discount} onChange={(event) => setDiscount(event.target.value)} inputMode="decimal" />
          </label>
          <label className="tool-field">
            <span>Tax %</span>
            <input className="tool-input" value={tax} onChange={(event) => setTax(event.target.value)} inputMode="decimal" />
          </label>
        </div>
        <pre className="tool-code">{invoice}</pre>
        <button type="button" className="px-btn" onClick={() => { copy(invoice, "invoice"); say?.("Copied. The totals agree with themselves."); }}>
          {copied === "invoice" ? "Copied" : "Copy the invoice"}
        </button>
      </div>

      <p className="tool-note">
        The discount comes off first and the tax goes on second, which is the
        order on every invoice and the difference in a hundredth.
      </p>
    </div>
  );
}
