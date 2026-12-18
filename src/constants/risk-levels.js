/**
 * The risk level scale, lowest first.
 * Placeholder scale: confirm with the IDM team before relying on it.
 */
export const riskLevels = [
  { value: 'negligible', text: 'Negligible' },
  { value: 'very-low', text: 'Very low' },
  { value: 'low', text: 'Low' },
  { value: 'medium', text: 'Medium' },
  { value: 'high', text: 'High' },
  { value: 'very-high', text: 'Very high' }
]

export const riskLevelValues = riskLevels.map(({ value }) => value)

/**
 * The longest comment allowed for each disease
 */
export const USER_COMMENT_MAX_LENGTH = 500

/**
 * Returns the display text for a risk level value, or the value itself when it is not on the scale
 * @param {string} value
 * @returns {string}
 */
export function riskLevelText(value) {
  return riskLevels.find((level) => level.value === value)?.text ?? value
}
