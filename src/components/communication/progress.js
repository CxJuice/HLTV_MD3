import { materialControl } from "../foundation/material.js";
function createLinearProgress({ indeterminate, value, ...options } = {}) {
  const progress = materialControl("md-linear-progress", "progress", options, "linear");
  if (indeterminate != null) progress.indeterminate = Boolean(indeterminate);
  if (value != null) progress.value = value;
  return progress;
}
export {
  createLinearProgress
};
