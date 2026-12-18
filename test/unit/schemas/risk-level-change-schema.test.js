import {
  toFormValues,
  validateRiskLevelChange
} from '#/schemas/risk-level-change-schema.js'
import {
  currentRiskLevels,
  validFormPayload,
  validRiskLevelChange
} from '#test/helpers/risk-level-fixtures.js'

const errorsFor = (overrides, diseases = currentRiskLevels()) =>
  validateRiskLevelChange({ ...validFormPayload(), ...overrides }, diseases)
    .errors

describe('#validateRiskLevelChange', () => {
  test('Should return the risk level change for a valid payload', () => {
    const { value, errors } = validateRiskLevelChange(
      validFormPayload(),
      currentRiskLevels()
    )

    expect(errors).toBeUndefined()
    expect(value).toEqual(validRiskLevelChange())
  })

  test('Should trim each comment and drop fields that are not part of the form', () => {
    const { value } = validateRiskLevelChange(
      {
        ...validFormPayload(),
        'userComment-asf': '  New outbreaks reported in domestic pigs.  ',
        crumb: 'token'
      },
      currentRiskLevels()
    )

    expect(value).toEqual(validRiskLevelChange())
    expect(value).not.toHaveProperty('crumb')
  })

  test('Should return the errors for each disease in form order, risk level before comment, when the payload is empty', () => {
    const { errors } = validateRiskLevelChange({}, currentRiskLevels())

    expect(Object.entries(errors)).toEqual([
      ['newRiskLevel-asf', 'Select the new risk level for African swine fever'],
      [
        'userComment-asf',
        'Explain why the risk level for African swine fever has changed'
      ],
      [
        'newRiskLevel-hpai',
        'Select the new risk level for Highly pathogenic avian influenza'
      ],
      [
        'userComment-hpai',
        'Explain why the risk level for Highly pathogenic avian influenza has changed'
      ],
      ['newRiskLevel-bluetongue', 'Select the new risk level for Bluetongue'],
      [
        'userComment-bluetongue',
        'Explain why the risk level for Bluetongue has changed'
      ]
    ])
  })

  test('Should return only the error for a disease with no risk level chosen', () => {
    expect(errorsFor({ 'newRiskLevel-hpai': undefined })).toEqual({
      'newRiskLevel-hpai':
        'Select the new risk level for Highly pathogenic avian influenza'
    })
  })

  test('Should reject a risk level that is not on the scale', () => {
    expect(errorsFor({ 'newRiskLevel-asf': 'extreme' })).toEqual({
      'newRiskLevel-asf': 'Select the new risk level for African swine fever'
    })
  })

  test.each([['negligible'], ['very-high']])(
    'Should accept %s, at either end of the scale',
    (level) => {
      expect(errorsFor({ 'newRiskLevel-asf': level })).toBeUndefined()
    }
  )

  test.each([
    ['asf', 'African swine fever'],
    ['hpai', 'Highly pathogenic avian influenza'],
    ['bluetongue', 'Bluetongue']
  ])('Should require a comment for %s', (id, name) => {
    expect(errorsFor({ [`userComment-${id}`]: undefined })).toEqual({
      [`userComment-${id}`]: `Explain why the risk level for ${name} has changed`
    })
  })

  test('Should require a comment when the risk level stays the same', () => {
    expect(
      errorsFor({ 'newRiskLevel-hpai': 'high', 'userComment-hpai': '' })
    ).toEqual({
      'userComment-hpai':
        'Explain why the risk level for Highly pathogenic avian influenza has changed'
    })
  })

  test('Should reject a blank comment', () => {
    expect(errorsFor({ 'userComment-asf': '   ' })).toEqual({
      'userComment-asf':
        'Explain why the risk level for African swine fever has changed'
    })
  })

  test('Should accept a comment of 500 characters', () => {
    expect(errorsFor({ 'userComment-asf': 'a'.repeat(500) })).toBeUndefined()
  })

  test('Should reject a comment over 500 characters', () => {
    expect(errorsFor({ 'userComment-asf': 'a'.repeat(501) })).toEqual({
      'userComment-asf':
        'Explanation for African swine fever must be 500 characters or less'
    })
  })

  test('Should count a line break as one character', () => {
    const { value } = validateRiskLevelChange(
      {
        ...validFormPayload(),
        'userComment-asf': `${'a'.repeat(250)}\r\n${'b'.repeat(249)}`
      },
      currentRiskLevels()
    )

    expect(value.changes[0].userComment).toBe(
      `${'a'.repeat(250)}\n${'b'.repeat(249)}`
    )
  })

  test('Should reject a comment over 500 characters once line breaks are counted once', () => {
    expect(
      errorsFor({
        'userComment-asf': `${'a'.repeat(250)}\r\n${'b'.repeat(250)}`
      })
    ).toEqual({
      'userComment-asf':
        'Explanation for African swine fever must be 500 characters or less'
    })
  })

  test('Should keep the chosen risk levels and comments when the form has errors', () => {
    const { values } = validateRiskLevelChange(
      { 'newRiskLevel-asf': 'high', 'userComment-hpai': 'Kept' },
      currentRiskLevels()
    )

    expect(values).toEqual({
      newRiskLevels: { asf: 'high', hpai: undefined, bluetongue: undefined },
      userComments: { asf: undefined, hpai: 'Kept', bluetongue: undefined }
    })
  })
})

describe('#toFormValues', () => {
  test('Should turn a risk level change back into form values', () => {
    expect(toFormValues(validRiskLevelChange())).toEqual({
      newRiskLevels: { asf: 'high', hpai: 'high', bluetongue: 'very-low' },
      userComments: {
        asf: 'New outbreaks reported in domestic pigs.',
        hpai: 'No change in wild bird findings.',
        bluetongue: 'Vector season has ended.'
      }
    })
  })

  test('Should round trip through the form', () => {
    const { newRiskLevels, userComments } = toFormValues(validRiskLevelChange())
    const payload = Object.fromEntries(
      currentRiskLevels().flatMap(({ id }) => [
        [`newRiskLevel-${id}`, newRiskLevels[id]],
        [`userComment-${id}`, userComments[id]]
      ])
    )

    expect(validateRiskLevelChange(payload, currentRiskLevels()).value).toEqual(
      validRiskLevelChange()
    )
  })
})
