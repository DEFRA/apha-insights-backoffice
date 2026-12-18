import { updateRiskLevelPresenter } from '#/presenters/update-risk-level/update-risk-level-presenter.js'
import { currentRiskLevels } from '#test/helpers/risk-level-fixtures.js'

const HINT =
  'This short summary will be published with the risk level. It will be read by APHA directors and senior leaders.'

const checkedValue = (radios) =>
  radios.items.find((item) => item.checked)?.value

describe('#updateRiskLevelPresenter', () => {
  test('Should provide an empty form with a radio group for each disease', () => {
    const result = updateRiskLevelPresenter({ diseases: currentRiskLevels() })

    expect(result).toMatchObject({
      pageTitle: 'Update risk level',
      heading: 'Update risk level',
      intro:
        'Select the new risk level, and add a comment to explain why it has changed.',
      errorList: []
    })
    expect(result.diseases).toHaveLength(3)
  })

  test('Should provide a back link to the select diseases page', () => {
    const result = updateRiskLevelPresenter({ diseases: currentRiskLevels() })

    expect(result.backLink).toEqual({
      href: '/update-risk-level',
      text: 'Back'
    })
  })

  test('Should provide fields only for the diseases it is given', () => {
    const [asf] = currentRiskLevels()
    const result = updateRiskLevelPresenter({ diseases: [asf] })

    expect(result.diseases.map(({ name }) => name)).toEqual([
      'African swine fever'
    ])
  })

  test('Should provide a comment box with a character count for each disease', () => {
    const result = updateRiskLevelPresenter({ diseases: currentRiskLevels() })

    expect(result.diseases.map(({ userComment }) => userComment)).toEqual([
      {
        id: 'userComment-asf',
        name: 'userComment-asf',
        label: {
          text: 'Explain why the risk level has changed',
          visuallyHiddenSuffix: ' for African swine fever',
          classes: 'govuk-label--s'
        },
        hint: { text: HINT },
        maxlength: 500,
        value: undefined,
        errorMessage: undefined
      },
      {
        id: 'userComment-hpai',
        name: 'userComment-hpai',
        label: {
          text: 'Explain why the risk level has changed',
          visuallyHiddenSuffix: ' for Highly pathogenic avian influenza',
          classes: 'govuk-label--s'
        },
        hint: { text: HINT },
        maxlength: 500,
        value: undefined,
        errorMessage: undefined
      },
      {
        id: 'userComment-bluetongue',
        name: 'userComment-bluetongue',
        label: {
          text: 'Explain why the risk level has changed',
          visuallyHiddenSuffix: ' for Bluetongue',
          classes: 'govuk-label--s'
        },
        hint: { text: HINT },
        maxlength: 500,
        value: undefined,
        errorMessage: undefined
      }
    ])
  })

  test('Should show the disease and its current risk level in each radio group', () => {
    const [asf] = updateRiskLevelPresenter({
      diseases: currentRiskLevels()
    }).diseases

    expect(asf.name).toBe('African swine fever')
    expect(asf.radios.idPrefix).toBe('newRiskLevel-asf')
    expect(asf.radios.fieldset.legend.text).toBe('African swine fever')
    expect(asf.radios.hint.text).toBe('Current risk level: Medium')
  })

  test('Should offer every risk level, lowest first, for each disease', () => {
    const [asf] = updateRiskLevelPresenter({
      diseases: currentRiskLevels()
    }).diseases

    expect(asf.radios.items).toEqual([
      { value: 'negligible', text: 'Negligible', checked: false },
      { value: 'very-low', text: 'Very low', checked: false },
      { value: 'low', text: 'Low', checked: false },
      { value: 'medium', text: 'Medium', checked: false },
      { value: 'high', text: 'High', checked: false },
      { value: 'very-high', text: 'Very high', checked: false }
    ])
  })

  test('Should keep the submitted risk levels and comments', () => {
    const result = updateRiskLevelPresenter({
      diseases: currentRiskLevels(),
      values: {
        newRiskLevels: { asf: 'high', hpai: 'high', bluetongue: 'very-low' },
        userComments: { asf: 'Kept', hpai: 'Also kept' }
      }
    })

    expect(result.diseases.map(({ radios }) => checkedValue(radios))).toEqual([
      'high',
      'high',
      'very-low'
    ])
    expect(result.diseases.map(({ userComment }) => userComment.value)).toEqual(
      ['Kept', 'Also kept', undefined]
    )
  })

  test('Should present errors inline and in form order for the error summary', () => {
    const result = updateRiskLevelPresenter({
      diseases: currentRiskLevels(),
      errors: {
        'userComment-bluetongue': 'Enter a comment for Bluetongue',
        'newRiskLevel-bluetongue': 'Select the new risk level for Bluetongue',
        'userComment-asf': 'Enter a comment for African swine fever',
        'newRiskLevel-asf': 'Select the new risk level for African swine fever'
      }
    })

    expect(result.pageTitle).toBe('Error: Update risk level')
    expect(result.diseases[0].radios.errorMessage).toEqual({
      text: 'Select the new risk level for African swine fever'
    })
    expect(result.diseases[0].userComment.errorMessage).toEqual({
      text: 'Enter a comment for African swine fever'
    })
    expect(result.diseases[1].radios.errorMessage).toBeUndefined()
    expect(result.diseases[1].userComment.errorMessage).toBeUndefined()
    expect(result.errorList).toEqual([
      {
        text: 'Select the new risk level for African swine fever',
        href: '#newRiskLevel-asf'
      },
      {
        text: 'Enter a comment for African swine fever',
        href: '#userComment-asf'
      },
      {
        text: 'Select the new risk level for Bluetongue',
        href: '#newRiskLevel-bluetongue'
      },
      {
        text: 'Enter a comment for Bluetongue',
        href: '#userComment-bluetongue'
      }
    ])
  })
})
