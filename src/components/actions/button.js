import { materialControl } from "../foundation/material.js";
const tags = Object.freeze({ filled: "md-filled-button", tonal: "md-filled-tonal-button", text: "md-text-button",
  outlined: "md-outlined-button", elevated: "md-elevated-button" });
function createButton({ variant = "text", href, type = "button", ...options } = {}) {
  if (!tags[variant]) throw new TypeError(`Unsupported button variant: ${variant}`);
  const button = materialControl(tags[variant], "button", options, variant);
  button.type = type;
  if (href) button.setAttribute("href", href);
  return button;
}
function createPillAction({ label, href, className = "", primary = false, compact = false, disabled, ariaLabel, onClick } = {}) {
  const button = createButton({ label, href, className: (className + " md3-pill-action").trim(), variant: primary ? "filled" : "tonal", disabled, ariaLabel, onClick });
  button.dataset.density = compact ? "compact" : "standard";
  return button;
}
function createActionLink(href, className, label, { primary = false, compact = false } = {}) {
  const button = createPillAction({ label, href: href || "#", className, primary, compact });
  if (!href || href === "#") {
    button.setAttribute("aria-disabled", "true");
    button.disabled = true;
  }
  return button;
}
export {
  createActionLink,
  createButton,
  createPillAction
};
