import { materialControl } from "../foundation/material.js";
function createTextField({ label, type, supportingText, error, required, ...options } = {}) {
  const field = materialControl("md-outlined-text-field", "text-field", options, "outlined");
  if (label != null) field.label = label;
  if (type) field.type = type;
  if (supportingText) field.supportingText = supportingText;
  if (error != null) field.error = Boolean(error);
  if (required != null) field.required = Boolean(required);
  return field;
}
export {
  createTextField
};
