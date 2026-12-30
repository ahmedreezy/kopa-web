export const term = offer => offer.duration + ' ' + offer.duration_unit
export const byName = (a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })
  || (a.slug || a.id).localeCompare(b.slug || b.id)

export function filterLenders(lenders, filters) {
  const search = (filters.q || '').trim().toLowerCase()
  return lenders.toSorted(byName).flatMap(lender => {
    const companyMatches = lender.name.toLowerCase().includes(search)
    const offers = lender.offers.filter(offer =>
      (companyMatches || offer.name.toLowerCase().includes(search))
      && (!filters.amount || String(offer.principal_amount) === filters.amount)
      && (!filters.term || term(offer) === filters.term)
      && (!filters.frequency || offer.repayment_frequencies.includes(filters.frequency))
    ).sort(byName)
    if (!offers.length) return []
    const featured = offers.find(offer => offer.product_id === lender.featured_product_id) || offers[0]
    return [{ ...lender, offers: [featured, ...offers.filter(offer => offer !== featured)] }]
  })
}

export function commonFrequency(first, second) {
  return first.repayment_frequencies.find(frequency => second.repayment_frequencies.includes(frequency))
}

export function starterPair(lenders) {
  const offers = lenders.toSorted(byName).flatMap(lender => lender.offers.toSorted(byName))
  for (const [index, first] of offers.entries()) {
    const second = offers.slice(index + 1).find(offer =>
      first.slug !== offer.slug && first.principal_amount === offer.principal_amount
      && term(first) === term(offer) && commonFrequency(first, offer)
    )
    if (second) return [first, second]
  }
  return []
}

export function selectedOffers(offers, query) {
  const ids = new Set([query.first, query.second])
  return Array.from(ids, id => offers.find(offer => offer.id === id)).filter(Boolean)
}

export function selectionQuery(offers) {
  return { first: offers[0]?.id, second: offers[1]?.id }
}
