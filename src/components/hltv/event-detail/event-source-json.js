function eventSourceJson(source, attribute) {
  try {
    return JSON.parse(source?.getAttribute(attribute) || "null");
  } catch (_) {
    return null;
  }
}
export {
  eventSourceJson
};
