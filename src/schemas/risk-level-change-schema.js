import Joi from 'joi'

import {
  USER_COMMENT_MAX_LENGTH,
  riskLevelValues
} from '#/constants/risk-levels.js'

/**
 * The form field holding a disease's new risk level
 * @param {string} diseaseId
 * @returns {string}
 */
export const newRiskLevelFieldName = (diseaseId) => `newRiskLevel-${diseaseId}`

/**
 * The form field holding a disease's comment
 * @param {string} diseaseId
 * @returns {string}
 */
export const userCommentFieldName = (diseaseId) => `userComment-${diseaseId}`

const newRiskLevelMessage = (name) => `Select the new risk level for ${name}`

const userCommentMessage = (name) =>
  `Explain why the risk level for ${name} has changed`

const newRiskLevelSchema = (name) =>
  Joi.string()
    .valid(...riskLevelValues)
    .required()
    .messages({
      'any.required': newRiskLevelMessage(name),
      'string.empty': newRiskLevelMessage(name),
      'any.only': newRiskLevelMessage(name)
    })

const userCommentSchema = (name) =>
  Joi.string()
    .trim()
    .required()
    // Browsers submit line breaks as CRLF, but the character count treats each as one character
    .replace(/\r\n/g, '\n')
    .max(USER_COMMENT_MAX_LENGTH)
    .messages({
      'any.required': userCommentMessage(name),
      'string.empty': userCommentMessage(name),
      'string.max': `Explanation for ${name} must be ${USER_COMMENT_MAX_LENGTH} characters or less`
    })

const buildSchema = (diseases) =>
  Joi.object(
    Object.fromEntries(
      diseases.flatMap(({ id, name }) => [
        [newRiskLevelFieldName(id), newRiskLevelSchema(name)],
        [userCommentFieldName(id), userCommentSchema(name)]
      ])
    )
  )

/**
 * Turns a validated risk level change back into form values, so the form can be pre-filled
 * @param {{changes: object[]}} riskLevelChange
 * @returns {{newRiskLevels: Record<string, string>, userComments: Record<string, string>}}
 */
export const toFormValues = ({ changes }) => ({
  newRiskLevels: Object.fromEntries(
    changes.map(({ id, newRiskLevel }) => [id, newRiskLevel])
  ),
  userComments: Object.fromEntries(
    changes.map(({ id, userComment }) => [id, userComment])
  )
})

/**
 * Validates an update risk level form payload
 * @param {object} payload - the raw form payload
 * @param {{id: string, name: string, currentRiskLevel: string}[]} diseases - the diseases on the form
 * @returns {{ value?: object, errors?: Record<string, string>, values: object }} the risk level change,
 * or an error message per field, plus the submitted values for re-rendering the form
 */
export function validateRiskLevelChange(payload, diseases) {
  const { value, error } = buildSchema(diseases).validate(payload, {
    abortEarly: false,
    stripUnknown: true
  })

  const values = {
    newRiskLevels: Object.fromEntries(
      diseases.map(({ id }) => [id, payload[newRiskLevelFieldName(id)]])
    ),
    userComments: Object.fromEntries(
      diseases.map(({ id }) => [id, payload[userCommentFieldName(id)]])
    )
  }

  if (error) {
    const errors = {}
    for (const { path, message } of error.details) {
      errors[path[0]] ??= message
    }

    return { errors, values }
  }

  const changes = diseases.map(({ id, name, currentRiskLevel }) => ({
    id,
    disease: name,
    currentRiskLevel,
    newRiskLevel: value[newRiskLevelFieldName(id)],
    userComment: value[userCommentFieldName(id)]
  }))

  return { value: { changes }, values }
}
