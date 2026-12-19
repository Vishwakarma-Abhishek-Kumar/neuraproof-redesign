import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import emailjs from "@emailjs/browser";
import { ArrowRight, Check, LoaderCircle, X } from "lucide-react";
import { CONTACT, EMAIL } from "../content/site";
import { useContact } from "./ContactContext";
import { useDialog } from "../hooks/useDialog";
import { EASE_SILK } from "../lib/motion";
import { BottleMark } from "./Chapter";

type Fields = { name: string; phone: string; email: string; instagram: string; message: string };
const EMPTY: Fields = { name: "", phone: "", email: "", instagram: "", message: "" };
type Errors = Partial<Record<keyof Fields | "contact", string>>;

/** Same rules as the live site's form. */
function validate(f: Fields): Errors {
  const e: Errors = {};
  if (!f.name.trim()) e.name = CONTACT.errors.name;
  const hasPhone = !!f.phone.trim();
  const hasEmail = !!f.email.trim();
  const hasInstagram = !!f.instagram.trim();
  if (!hasPhone && !hasEmail && !hasInstagram) {
    e.contact = CONTACT.errors.contact;
  } else {
    if (hasEmail && !/\S+@\S+\.\S+/.test(f.email)) e.email = CONTACT.errors.email;
    if (hasPhone && !/^\+?[0-9\s\-()]{7,20}$/.test(f.phone)) e.phone = CONTACT.errors.phone;
  }
  if (!f.message.trim()) e.message = CONTACT.errors.messageRequired;
  else if (f.message.trim().length < 10) e.message = CONTACT.errors.messageShort;
  return e;
}

const env = (v: unknown) => (typeof v === "string" ? v.trim().replace(/^['"]|['"]$/g, "") : "");

/** Maps EmailJS failures to the same helpful messages the live site shows. */
function describeError(err: unknown, templateId: string): string {
  const text = String((err as { text?: string })?.text ?? "").toLowerCase();
  if (text.includes("template id not found")) {
    const hint = templateId.startsWith("template_") ? templateId : `unexpected-format:${templateId}`;
    return `EmailJS template ID was not found. Current value: ${hint}. Verify VITE_EMAILJS_TEMPLATE_ID, make sure it exists in your EmailJS dashboard, and ensure it belongs to the same account as your public key.`;
  }
  if (text.includes("service id not found"))
    return "EmailJS service ID was not found. Please verify VITE_EMAILJS_SERVICE_ID and confirm it belongs to the same EmailJS account as the public key.";
  if (text.includes("public key") || text.includes("api key"))
    return "EmailJS public key is invalid. Please verify VITE_EMAILJS_PUBLIC_KEY and ensure it is from the correct EmailJS account.";
  return (err as { text?: string })?.text || CONTACT.errors.generic;
}

export function ContactModal() {
  const { isOpen, close } = useContact();
  const reduce = useReducedMotion();
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [submitError, setSubmitError] = useState<string | null>(null);

  useDialog(panel, isOpen, close);

  useEffect(() => {
    if (isOpen) {
      setFields(EMPTY);
      setErrors({});
      setSubmitError(null);
      setStatus("idle");
    }
  }, [isOpen]);

  const set = (k: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFields((f) => ({ ...f, [k]: e.target.value }));
    if (errors[k] || (errors.contact && k !== "name" && k !== "message")) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[k];
        if (k !== "name" && k !== "message") delete next.contact;
        return next;
      });
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found = validate(fields);
    setErrors(found);
    if (Object.keys(found).length) {
      const first = (["name", "phone", "email", "instagram", "message"] as const).find((k) => found[k]) ?? (found.contact ? "phone" : null);
      if (first) panel.current?.querySelector<HTMLElement>(`#contact-${first}`)?.focus();
      return;
    }

    setStatus("sending");
    setSubmitError(null);
    const serviceId = env(import.meta.env.VITE_EMAILJS_SERVICE_ID);
    const templateId = env(import.meta.env.VITE_EMAILJS_TEMPLATE_ID);
    const publicKey = env(import.meta.env.VITE_EMAILJS_PUBLIC_KEY);

    if (
      !serviceId ||
      !templateId ||
      !publicKey ||
      serviceId === "your_service_id_here" ||
      templateId === "your_template_id_here" ||
      publicKey === "your_public_key_here"
    ) {
      await new Promise((r) => setTimeout(r, 600));
      setStatus("idle");
      setSubmitError(CONTACT.errors.notConfigured);
      return;
    }

    try {
      await emailjs.send(serviceId, templateId, { ...fields, to_email: EMAIL, reply_to: fields.email }, { publicKey });
      setStatus("sent");
      setFields(EMPTY);
    } catch (err) {
      console.error("EmailJS Error:", err);
      setStatus("idle");
      setSubmitError(describeError(err, templateId));
    }
  };

  const field = (k: keyof Fields, opts: { type?: string; autoComplete?: string; inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"] } = {}) => {
    const errId = `contact-${k}-error`;
    const invalid = !!errors[k] || (!!errors.contact && (k === "phone" || k === "email" || k === "instagram"));
    return (
      <div className="flex flex-col gap-2">
        <label htmlFor={`contact-${k}`} className="px-1 text-[0.875rem] font-[650]">
          {CONTACT.fields[k].label}
        </label>
        {k === "message" ? (
          <textarea
            id={`contact-${k}`}
            name={k}
            rows={4}
            value={fields[k]}
            onChange={set(k)}
            placeholder={CONTACT.fields[k].placeholder}
            aria-invalid={invalid || undefined}
            aria-describedby={errors[k] ? errId : undefined}
            className="w-full resize-none rounded-[1.1rem] border-[1.5px] border-line bg-bone/[0.04] px-4 py-3 text-[1.0625rem] leading-relaxed text-bone outline-none transition-colors placeholder:text-bone/40 focus:border-gold/70 focus:bg-bone/[0.07] aria-[invalid]:border-error [@media(max-height:800px)]:h-24"
          />
        ) : (
          <input
            id={`contact-${k}`}
            name={k}
            type={opts.type ?? "text"}
            autoComplete={opts.autoComplete}
            inputMode={opts.inputMode}
            value={fields[k]}
            onChange={set(k)}
            placeholder={CONTACT.fields[k].placeholder}
            aria-invalid={invalid || undefined}
            aria-describedby={[errors[k] ? errId : "", errors.contact && k !== "name" ? "contact-error" : ""].filter(Boolean).join(" ") || undefined}
            className="h-12 w-full rounded-[0.9rem] border-[1.5px] border-line bg-bone/[0.04] px-4 text-[1.0625rem] text-bone outline-none transition-colors placeholder:text-bone/40 focus:border-gold/70 focus:bg-bone/[0.07] aria-[invalid]:border-error"
          />
        )}
        {errors[k] && (
          <p id={errId} className="px-1 text-sm font-[550] text-error">
            {errors[k]}
          </p>
        )}
      </div>
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { delay: 0.15 } }}
        >
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={close}
            className="absolute inset-0 bg-void/70 backdrop-blur-md"
          />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descId}
            data-lenis-prevent=""
            className="grain relative max-h-[calc(100svh-1rem)] w-full max-w-xl overflow-y-auto rounded-t-[2rem] bg-void-2/95 px-6 pb-8 pt-7 text-bone shadow-[0_40px_120px_-30px_rgb(0_0_0/0.8)] ring-1 ring-inset ring-bone/12 backdrop-blur-xl sm:max-h-[calc(100svh-3rem)] sm:rounded-[2rem] sm:px-10 sm:pb-10 sm:pt-9 sm:[@media(max-height:940px)]:pb-8 sm:[@media(max-height:940px)]:pt-7 overscroll-contain [scrollbar-color:rgb(255_255_255/0.16)_transparent] [scrollbar-width:thin]"
            initial={reduce ? { opacity: 0 } : { y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { y: 40, opacity: 0 }}
            transition={{ duration: 0.7, ease: EASE_SILK }}
          >
            <button
              type="button"
              onClick={close}
              aria-label="Close contact form"
              className="absolute right-4 top-4 flex size-11 items-center justify-center rounded-full bg-bone/[0.07] transition-[background-color,color,transform] duration-500 ease-[var(--ease-silk)] hover:rotate-90 hover:bg-bone hover:text-ink sm:right-6 sm:top-6"
            >
              <X aria-hidden="true" className="size-5" strokeWidth={1.5} />
            </button>

            {status === "sent" ? (
              <div className="flex flex-col items-center py-10 text-center" role="status">
                <span className="mb-6 flex size-16 items-center justify-center rounded-full bg-gold text-ink">
                  <Check aria-hidden="true" className="size-7" strokeWidth={1.5} />
                </span>
                <h2 id={titleId} className="display-md mb-3">
                  {CONTACT.successTitle}
                </h2>
                <p id={descId} className="mb-8 text-fog">
                  {CONTACT.successText}
                </p>
                <button type="button" onClick={close} className="h-12 rounded-full bg-gold px-8 font-[650] text-ink transition-colors hover:bg-bone">
                  {CONTACT.close}
                </button>
              </div>
            ) : (
              <>
                <div className="mb-8 flex items-center gap-3 [@media(max-height:940px)]:mb-5 [@media(max-height:800px)]:hidden">
                  <span aria-hidden="true" className="flex size-11 items-center justify-center rounded-full border-[1.5px] border-gold/35">
                    <BottleMark className="h-5 w-auto text-gold" />
                  </span>
                </div>
                <h2 id={titleId} className="display-md mb-3">
                  {CONTACT.modalTitle}
                </h2>
                <p id={descId} className="mb-8 text-fog [@media(max-height:940px)]:mb-6">
                  {CONTACT.modalSub}
                </p>

                <div aria-live="assertive">
                  {(submitError || errors.contact) && (
                    <p id={errors.contact ? "contact-error" : undefined} role="alert" className="mb-6 rounded-[1.1rem] border-[1.5px] border-error/30 bg-error/[0.06] px-4 py-3 text-sm font-[550] text-error">
                      {submitError ?? errors.contact}
                    </p>
                  )}
                </div>

                <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5 [@media(max-height:940px)]:gap-4">
                  {field("name", { autoComplete: "name" })}
                  <div className="grid gap-5 sm:grid-cols-2 [@media(max-height:940px)]:gap-4">
                    {field("phone", { type: "tel", autoComplete: "tel", inputMode: "tel" })}
                    {field("email", { type: "email", autoComplete: "email", inputMode: "email" })}
                  </div>
                  {field("instagram", { autoComplete: "off" })}
                  {field("message")}
                  <button
                    type="submit"
                    disabled={status === "sending"}
                    className="group relative isolate mt-2 inline-flex h-14 items-center justify-center gap-2 overflow-hidden rounded-full bg-gold px-8 text-[1.0625rem] font-[650] text-ink disabled:cursor-wait disabled:opacity-80"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 -left-1/2 -z-10 w-1/3 -skew-x-[24deg] bg-gradient-to-r from-transparent via-white/70 to-transparent opacity-0 transition-[transform,opacity] duration-[900ms] ease-[var(--ease-silk)] group-hover:translate-x-[420%] group-hover:opacity-100 group-focus-visible:translate-x-[420%] group-focus-visible:opacity-100 motion-reduce:hidden"
                    />
                    {status === "sending" ? (
                      <>
                        <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> {CONTACT.sending}
                      </>
                    ) : (
                      <>
                        {CONTACT.submit}
                        <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-500 group-hover:translate-x-1" strokeWidth={1.75} />
                      </>
                    )}
                  </button>
                </form>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
