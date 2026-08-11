import {describe, expect, it} from "vitest"
import {DOMAIN_SEARCH_DEFAULT_LIMIT, DOMAIN_SEARCH_MAX_LIMIT} from "./constants"
import {
    buildDomainSearchQuery,
    buildFindEmailQuery,
    domainSearchParamsSchema,
    findEmailParamsSchema,
} from "./params"

describe("findEmailParamsSchema", () => {
    it("treats blank and whitespace-only values as absent", () => {
        expect(
            findEmailParamsSchema.parse({
                linkedinUrl: "https://www.linkedin.com/in/ada-lovelace",
                domain: "",
                company: "   ",
                firstName: undefined,
            })
        ).toEqual({
            domain: null,
            company: null,
            linkedinUrl: "https://www.linkedin.com/in/ada-lovelace",
            firstName: null,
            lastName: null,
            fullName: null,
        })
    })

    it("trims surrounding whitespace", () => {
        expect(
            findEmailParamsSchema.parse({
                domain: " stripe.com ",
                fullName: "Ada Lovelace",
            }).domain
        ).toBe("stripe.com")
    })

    it("accepts a domain with a first and last name", () => {
        expect(
            findEmailParamsSchema.safeParse({
                domain: "reddit.com",
                firstName: "Ada",
                lastName: "Lovelace",
            }).success
        ).toBe(true)
    })

    it("accepts a company name with a full name", () => {
        expect(
            findEmailParamsSchema.safeParse({company: "Reddit", fullName: "Ada Lovelace"}).success
        ).toBe(true)
    })

    it("accepts a LinkedIn URL on its own", () => {
        expect(
            findEmailParamsSchema.safeParse({
                linkedinUrl: "https://www.linkedin.com/in/ada-lovelace",
            }).success
        ).toBe(true)
    })

    it("rejects a company with no name", () => {
        const parsed = findEmailParamsSchema.safeParse({domain: "reddit.com"})
        expect(parsed.success).toBe(false)
        if (!parsed.success) {
            expect(parsed.error.issues[0]?.message).toMatch(/full name/)
        }
    })

    it("rejects a name with no company", () => {
        const parsed = findEmailParamsSchema.safeParse({fullName: "Ada Lovelace"})
        expect(parsed.success).toBe(false)
        if (!parsed.success) {
            expect(parsed.error.issues[0]?.message).toMatch(/company/)
        }
    })

    it("rejects a first name without a last name", () => {
        const parsed = findEmailParamsSchema.safeParse({domain: "reddit.com", firstName: "Ada"})
        expect(parsed.success).toBe(false)
        if (!parsed.success) {
            expect(parsed.error.issues[0]?.message).toMatch(/first and last name/)
        }
    })

    it("rejects empty config", () => {
        expect(findEmailParamsSchema.safeParse({}).success).toBe(false)
    })
})

describe(buildFindEmailQuery, () => {
    it("prefers the domain over the company name", () => {
        const query = buildFindEmailQuery(
            findEmailParamsSchema.parse({
                domain: "reddit.com",
                company: "Reddit",
                fullName: "Ada Lovelace",
            })
        )
        expect(query.get("domain")).toBe("reddit.com")
        expect(query.has("company")).toBe(false)
    })

    it("falls back to the company name when there is no domain", () => {
        const query = buildFindEmailQuery(
            findEmailParamsSchema.parse({company: "Reddit", fullName: "Ada Lovelace"})
        )
        expect(query.get("company")).toBe("Reddit")
    })

    it("prefers a split name over a full name", () => {
        const query = buildFindEmailQuery(
            findEmailParamsSchema.parse({
                domain: "reddit.com",
                firstName: "Ada",
                lastName: "Lovelace",
                fullName: "Ada Lovelace",
            })
        )
        expect(query.get("first_name")).toBe("Ada")
        expect(query.get("last_name")).toBe("Lovelace")
        expect(query.has("full_name")).toBe(false)
    })

    it("uses the full name when only one part of the split name is set", () => {
        const query = buildFindEmailQuery(
            findEmailParamsSchema.parse({
                domain: "reddit.com",
                firstName: "Ada",
                fullName: "Ada Lovelace",
            })
        )
        expect(query.get("full_name")).toBe("Ada Lovelace")
        expect(query.has("first_name")).toBe(false)
    })

    it("sends the LinkedIn URL as Hunter's linkedin_handle param", () => {
        const query = buildFindEmailQuery(
            findEmailParamsSchema.parse({
                linkedinUrl: "https://www.linkedin.com/in/ada-lovelace",
            })
        )
        expect(query.get("linkedin_handle")).toBe("https://www.linkedin.com/in/ada-lovelace")
        expect(query.get("max_duration")).toBe("10")
    })
})

describe("domainSearchParamsSchema", () => {
    it("accepts a domain alone", () => {
        expect(domainSearchParamsSchema.safeParse({domain: "stripe.com"}).success).toBe(true)
    })

    it("accepts a company name alone", () => {
        expect(domainSearchParamsSchema.safeParse({company: "Stripe"}).success).toBe(true)
    })

    it("rejects empty config", () => {
        const parsed = domainSearchParamsSchema.safeParse({})
        expect(parsed.success).toBe(false)
        if (!parsed.success) {
            expect(parsed.error.issues[0]?.message).toMatch(/company domain or company name/)
        }
    })

    it("defaults limit when omitted", () => {
        expect(domainSearchParamsSchema.parse({domain: "stripe.com"}).limit).toBe(
            DOMAIN_SEARCH_DEFAULT_LIMIT
        )
    })

    it("normalizes degenerate limit values", () => {
        expect(domainSearchParamsSchema.parse({domain: "stripe.com", limit: 0}).limit).toBe(1)
        expect(domainSearchParamsSchema.parse({domain: "stripe.com", limit: 10.9}).limit).toBe(10)
    })

    it("rejects a limit above the maximum", () => {
        const parsed = domainSearchParamsSchema.safeParse({
            domain: "stripe.com",
            limit: DOMAIN_SEARCH_MAX_LIMIT + 1,
        })

        expect(parsed.success).toBe(false)
        if (!parsed.success) {
            expect(parsed.error.issues[0]?.message).toBe(
                `The limit must be ${DOMAIN_SEARCH_MAX_LIMIT} or lower.`
            )
        }
    })

    it("accepts a fractional limit that truncates to the maximum", () => {
        expect(
            domainSearchParamsSchema.parse({
                domain: "stripe.com",
                limit: DOMAIN_SEARCH_MAX_LIMIT + 0.9,
            }).limit
        ).toBe(DOMAIN_SEARCH_MAX_LIMIT)
    })

    it("accepts filters", () => {
        expect(
            domainSearchParamsSchema.parse({
                domain: "stripe.com",
                type: "personal",
                seniority: [{value: "executive"}],
                department: [{value: "sales"}],
            })
        ).toMatchObject({
            type: "personal",
            seniority: "executive",
            department: "sales",
        })
    })

    it("joins multiple seniority and department rows into Hunter's comma-delimited filter format", () => {
        expect(
            domainSearchParamsSchema.parse({
                domain: "stripe.com",
                seniority: [{value: "senior"}, {value: "executive"}],
                department: [{value: "it"}, {value: "management"}],
            })
        ).toMatchObject({
            seniority: "senior,executive",
            department: "it,management",
        })
    })

    it("treats missing or empty seniority and department rows as absent", () => {
        expect(
            domainSearchParamsSchema.parse({domain: "stripe.com", seniority: [], department: []})
        ).toMatchObject({
            seniority: null,
            department: null,
        })
        expect(domainSearchParamsSchema.parse({domain: "stripe.com"})).toMatchObject({
            seniority: null,
            department: null,
        })
    })
})

describe(buildDomainSearchQuery, () => {
    it("prefers the domain over the company name and includes the limit", () => {
        const query = buildDomainSearchQuery(
            domainSearchParamsSchema.parse({
                domain: "stripe.com",
                company: "Stripe",
                type: "personal",
                limit: 50,
            })
        )

        expect(query.get("domain")).toBe("stripe.com")
        expect(query.has("company")).toBe(false)
        expect(query.get("type")).toBe("personal")
        expect(query.get("limit")).toBe("50")
        expect(query.has("max_duration")).toBe(false)
    })

    it("falls back to the company name when there is no domain", () => {
        const query = buildDomainSearchQuery(domainSearchParamsSchema.parse({company: "Stripe"}))
        expect(query.get("company")).toBe("Stripe")
    })
})
