import {z} from "zod"
import {
    DOMAIN_SEARCH_DEFAULT_LIMIT,
    DOMAIN_SEARCH_DEPARTMENTS,
    DOMAIN_SEARCH_EMAIL_TYPES,
    DOMAIN_SEARCH_MAX_LIMIT,
    DOMAIN_SEARCH_SENIORITIES,
    HUNTER_MAX_REQUEST_DURATION_SECONDS,
} from "./constants"

/** Trim and treat blank / missing values as absent. */
const presentString = z
    .string()
    .trim()
    .optional()
    .transform((value) => value || null)

/**
 * Collapses a `CollectionInput` multi-select's `{value}` rows into Hunter's comma-delimited
 * filter format (or `null` when no rows are set).
 */
function joinMultiSelectRows<TValue extends string>(
    rows: Array<{value: TValue} | undefined> | undefined
): string | null {
    const values = (rows ?? []).flatMap((row) => (row === undefined ? [] : [row.value]))
    return values.length === 0 ? null : values.join(",")
}
/**
 * Email Finder accepts either a LinkedIn URL alone, or a company (domain or name)
 * plus a person's name (full name, or first + last).
 *
 * @see https://hunter.io/api-documentation/v2#email-finder
 */
export const findEmailParamsSchema = z
    .object({
        domain: presentString,
        company: presentString,
        linkedinUrl: presentString,
        firstName: presentString,
        lastName: presentString,
        fullName: presentString,
    })
    .superRefine((params, ctx) => {
        if (params.linkedinUrl !== null) return

        const hasCompany = params.domain !== null || params.company !== null
        const hasName =
            params.fullName !== null || (params.firstName !== null && params.lastName !== null)

        if (!hasCompany && !hasName) {
            ctx.addIssue({
                code: "custom",
                message: "Set a company domain or name, and a person's name, or a LinkedIn URL.",
            })
            return
        }
        if (!hasCompany) {
            ctx.addIssue({
                code: "custom",
                message: "Set a company domain or company name, or a LinkedIn URL.",
            })
            return
        }
        if (!hasName) {
            ctx.addIssue({
                code: "custom",
                message:
                    "Set the person's full name, or both their first and last name, or a LinkedIn URL.",
            })
        }
    })

export type FindEmailParams = z.input<typeof findEmailParamsSchema>
export type ResolvedFindEmailParams = z.output<typeof findEmailParamsSchema>

export function buildFindEmailQuery(params: ResolvedFindEmailParams): URLSearchParams {
    const query = new URLSearchParams()

    if (params.domain !== null) {
        query.set("domain", params.domain)
    } else if (params.company !== null) {
        query.set("company", params.company)
    }

    // Hunter's param is named `linkedin_handle`, but it accepts a full profile URL.
    if (params.linkedinUrl !== null) query.set("linkedin_handle", params.linkedinUrl)

    if (params.firstName !== null && params.lastName !== null) {
        query.set("first_name", params.firstName)
        query.set("last_name", params.lastName)
    } else if (params.fullName !== null) {
        query.set("full_name", params.fullName)
    }

    query.set("max_duration", String(HUNTER_MAX_REQUEST_DURATION_SECONDS))

    return query
}

/**
 * Domain Search needs a domain or company name. Filters and total limit are optional.
 *
 * `seniority` and `department` come from the configurator as arrays of `{value}` rows (one per
 * multi-select item) and are collapsed into Hunter's comma-delimited filter format, e.g.
 * `senior,executive`.
 *
 * @see https://hunter.io/api-documentation/v2#domain-search
 */
export const domainSearchParamsSchema = z
    .object({
        domain: presentString,
        company: presentString,
        type: z.enum(DOMAIN_SEARCH_EMAIL_TYPES).optional().nullable().default(null),
        seniority: z
            .array(z.object({value: z.enum(DOMAIN_SEARCH_SENIORITIES)}).optional())
            .optional()
            .transform(joinMultiSelectRows),
        department: z
            .array(z.object({value: z.enum(DOMAIN_SEARCH_DEPARTMENTS)}).optional())
            .optional()
            .transform(joinMultiSelectRows),
        limit: z
            .number()
            .optional()
            .nullable()
            .refine(
                (value) =>
                    value == null ||
                    Number.isNaN(value) ||
                    Math.trunc(value) <= DOMAIN_SEARCH_MAX_LIMIT,
                {message: `The limit must be ${DOMAIN_SEARCH_MAX_LIMIT} or lower.`}
            )
            .transform((value) => {
                if (value == null || Number.isNaN(value)) return DOMAIN_SEARCH_DEFAULT_LIMIT
                return Math.max(Math.trunc(value), 1)
            }),
    })
    .superRefine((params, ctx) => {
        if (params.domain === null && params.company === null) {
            ctx.addIssue({
                code: "custom",
                message: "Set a company domain or company name.",
            })
        }
    })

export type DomainSearchParams = z.input<typeof domainSearchParamsSchema>
export type ResolvedDomainSearchParams = z.output<typeof domainSearchParamsSchema>

export function buildDomainSearchQuery(params: ResolvedDomainSearchParams): URLSearchParams {
    const query = new URLSearchParams()

    if (params.domain !== null) {
        query.set("domain", params.domain)
    } else if (params.company !== null) {
        query.set("company", params.company)
    }

    if (params.type !== null) query.set("type", params.type)
    if (params.seniority !== null) query.set("seniority", params.seniority)
    if (params.department !== null) query.set("department", params.department)

    query.set("limit", String(params.limit))

    return query
}
