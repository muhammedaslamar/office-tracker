"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Button, IconButton } from "./button";
import { Icon } from "./icon";

interface Message {
  text: string;
  action?: { label: string; run: () => void };
}
interface Messages {
  /** Shows a short message, with a button such as Undo when there is an action. */
  toast: (text: string, action?: Message["action"]) => void;
  hideToast: () => void;
  /** Reads a message out to people who use a screen reader. */
  announce: (text: string) => void;
}

const MessageContext = createContext<Messages | null>(null);

export function useMessages(): Messages {
  const messages = useContext(MessageContext);
  if (!messages) throw new Error("MessageProvider is missing.");
  return messages;
}

export function MessageProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<(Message & { id: number }) | null>(null);
  const [spoken, setSpoken] = useState("");
  const count = useRef(0);

  const toast = useCallback((text: string, action?: Message["action"]) => {
    count.current += 1;
    setMessage({ text, action, id: count.current });
    const start = text.replace(/\.$/, "");
    setSpoken(action ? `${start}. ${action.label}: Control Z.` : start);
  }, []);
  const hideToast = useCallback(() => setMessage(null), []);
  const [messages] = useState<Messages>(() => ({ toast, hideToast, announce: setSpoken }));

  return (
    <MessageContext value={messages}>
      {children}
      {message && <Toast key={message.id} {...message} onHide={hideToast} />}
      <div className="sr-only" role="status">
        {spoken}
      </div>
    </MessageContext>
  );
}

/** It goes away by itself, but waits while someone points at it or uses it. */
function Toast({ text, action, onHide }: Message & { onHide: () => void }) {
  const [isHeld, setHeld] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const hide = useCallback(() => {
    if (box.current?.contains(document.activeElement))
      document.getElementById("main")?.focus({ preventScroll: true });
    onHide();
  }, [onHide]);
  const run = useCallback(() => {
    hide();
    action?.run();
  }, [hide, action]);

  useEffect(() => {
    if (isHeld) return;
    const timer = setTimeout(hide, action ? 20_000 : 8_000);
    return () => clearTimeout(timer);
  }, [isHeld, hide, action]);

  /* The button is far away for the Tab key, so Control Z works too. */
  useEffect(() => {
    if (!action) return;
    const onKey = (event: KeyboardEvent) => {
      const isUndo = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z";
      const isTyping = event.target instanceof Element && event.target.closest("input, dialog");
      if (isUndo && !isTyping) run();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [action, run]);

  return (
    <div
      ref={box}
      className="toast"
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <Icon name="check" />
      <span>{text}</span>
      {action && (
        <Button kind="text" onClick={run}>
          {action.label}
        </Button>
      )}
      <IconButton icon="x" label="Close message" onClick={hide} />
    </div>
  );
}
