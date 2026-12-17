import { Check, Cookie, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { setCookieConsent, useCookieConsent } from "@/lib/cookie-consent.js";
import { Button } from "@/ui/button.js";

export function CookieConsent() {
  const consent = useCookieConsent();
  const [reopened, setReopened] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  const visible = consent === null || reopened;

  useEffect(() => {
    if (reopened) {
      first.current?.focus({ preventScroll: true });
    }
  }, [reopened]);

  function close() {
    setReopened(false);
    if (reopened) {
      trigger.current?.focus({ preventScroll: true });
    }
  }

  return (
    <>
      <Button
        aria-expanded={visible}
        onClick={() => setReopened(true)}
        ref={trigger}
        variant="ghost"
      >
        <Cookie aria-hidden="true" className="size-4" />
        Cookie settings
      </Button>
      {visible ? (
        <section
          aria-label="Cookie settings"
          className="fixed inset-x-2 bottom-2 z-40 grid gap-2 border border-line-strong bg-paper px-3 py-2 shadow-graph sm:right-auto sm:bottom-5 sm:left-5 sm:max-w-sm sm:p-4"
          onKeyDown={(event) => {
            if (event.key === "Escape" && consent !== null) {
              close();
            }
          }}
        >
          <div className="flex items-start gap-2">
            <Cookie aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-accent-ink" />
            <p className="text-sm/snug">
              Choose whether to allow optional cookies. You can change your choice in the footer.
            </p>
            {consent === null ? null : (
              <Button
                aria-label="Close cookie settings"
                className="size-8"
                onClick={close}
                size="icon"
                variant="ghost"
              >
                <X aria-hidden="true" className="size-4" />
              </Button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(["denied", "granted"] as const).map((choice) => (
              <Button
                aria-pressed={consent === choice}
                key={choice}
                onClick={() => {
                  setCookieConsent(choice);
                  close();
                }}
                ref={choice === "denied" ? first : null}
                variant="secondary"
              >
                {consent === choice ? <Check aria-hidden="true" className="size-4" /> : null}
                {choice === "denied" ? "Decline" : "Accept"}
              </Button>
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}
