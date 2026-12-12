"use client";
/* ---------------------------------------------------------------------------
   CreatorBooking — the rate-card inquiry drawer.

   The visitor fills a structured brief; a button opens their mail app with the
   brief prefilled as the body of a message to shycodelix@gmail.com. Nothing is
   submitted, stored or sent from this page — the same contract the reference
   layout keeps.
   --------------------------------------------------------------------------- */
import { useEffect, useRef, useState } from "react";
import ShyIcon from "./ShyIcon";
import { Input } from "./ShyUI";

const BUDGETS = ["Under $250", "$250 – $750", "$750 – $2,000", "$2,000+", "Let's talk"];
const CHANNELS = ["Instagram DM", "Telegram", "Email"];

export default function CreatorBooking({ services, email }) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    project: services[0] || "",
    budget: BUDGETS[0],
    channel: CHANNELS[0],
    handle: "",
    brief: "",
  });

  useEffect(() => {
    if (!open) return undefined;
    closeRef.current?.focus();
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const set = (key) => (event) => setForm((previous) => ({ ...previous, [key]: event.target.value }));

  const subject = form.name ? `Booking — ${form.project} — ${form.name}` : `Booking — ${form.project}`;
  const body = [
    `Name & brand: ${form.name || "—"}`,
    `Email: ${form.email || "—"}`,
    `Project: ${form.project}`,
    `Budget: ${form.budget}`,
    `Preferred reply: ${form.channel}${form.handle ? ` — ${form.handle}` : ""}`,
    "",
    form.brief || "—",
  ].join("\n");
  const mailto = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return (
    <>
      <button type="button" className="shy-btn press" data-tone="primary" onClick={() => setOpen(true)}>
        Build your brief <ShyIcon name="arrow-ne" size="0.9em" />
      </button>

      {open ? (
        <div className="cr-drawer-scrim" onClick={() => setOpen(false)}>
          <div
            className="cr-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Booking inquiry"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="cr-drawer-head">
              <p className="cr-eyebrow">Your brief, your rate card</p>
              <button type="button" ref={closeRef} className="shy-btn press" data-tone="quiet" onClick={() => setOpen(false)}>
                Close
              </button>
            </div>
            <form
              className="cr-drawer-form"
              onSubmit={(event) => {
                event.preventDefault();
                window.location.href = mailto;
              }}
            >
              <Input label="Your name & brand" value={form.name} onChange={set("name")} name="name" autoComplete="name" />
              <Input label="Email" type="email" value={form.email} onChange={set("email")} name="email" autoComplete="email" />
              <Input as="select" label="Project" value={form.project} onChange={set("project")} name="project">
                {services.map((service) => (
                  <option key={service} value={service}>{service}</option>
                ))}
              </Input>
              <Input as="select" label="Budget" value={form.budget} onChange={set("budget")} name="budget">
                {BUDGETS.map((budget) => (
                  <option key={budget} value={budget}>{budget}</option>
                ))}
              </Input>
              <Input as="select" label="Preferred reply" value={form.channel} onChange={set("channel")} name="channel">
                {CHANNELS.map((channel) => (
                  <option key={channel} value={channel}>{channel}</option>
                ))}
              </Input>
              <Input
                label="Contact number or username"
                value={form.handle}
                onChange={set("handle")}
                name="handle"
                placeholder={form.channel === "Telegram" ? "@you on Telegram" : "Where you reply fastest"}
              />
              <Input
                as="textarea"
                label="Tell me about it"
                rows={5}
                value={form.brief}
                onChange={set("brief")}
                name="brief"
                placeholder="What you want to make, when it ships, and anything already decided."
              />
              <button type="submit" className="shy-btn press" data-tone="primary">
                Open your mail app with the brief <ShyIcon name="mail" size="0.9em" />
              </button>
              <p className="cr-drawer-note">
                Nothing is submitted from this page. Your mail app opens with the brief filled in; review it and press
                send there. Rate cards are shared personally by reply.
              </p>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
