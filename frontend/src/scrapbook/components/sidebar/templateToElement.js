/** A sidebar template minus its catalogue-only fields, ready to add to the page */
export function templateToElement(template) {
  // eslint-disable-next-line no-unused-vars
  const { id, name, category, ...element } = template
  return element
}
