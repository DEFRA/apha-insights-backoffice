const PAGE_TITLE = 'You are signed in'

/**
 * Formats data ready for presenting in the `/auth/signed-in` page
 * @module signedInPresenter
 * @param {{ name?: string, email?: string }} user
 */
export const signedInPresenter = (user) => ({
  pageTitle: PAGE_TITLE,
  heading: PAGE_TITLE,
  summaryRows: [
    { key: { text: 'Name' }, value: { text: user.name } },
    { key: { text: 'Email' }, value: { text: user.email } }
  ]
})
