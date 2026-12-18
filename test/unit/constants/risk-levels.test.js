import { riskLevelText, riskLevelValues } from '#/constants/risk-levels.js'

describe('#riskLevels', () => {
  test('Should expose the value of every level, lowest first', () => {
    expect(riskLevelValues).toEqual([
      'negligible',
      'very-low',
      'low',
      'medium',
      'high',
      'very-high'
    ])
  })

  test('Should give the display text for a value', () => {
    expect(riskLevelText('very-high')).toBe('Very high')
  })

  test('Should fall back to the value when it is not on the scale', () => {
    expect(riskLevelText('unknown')).toBe('unknown')
  })
})
