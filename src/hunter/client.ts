import {bind, complete, errored, isErrored} from "@attio/fetchable"
import {z} from "zod"
import {createLogger} from "../utils/logger"
import {
    DOMAIN_SEARCH_DEPARTMENTS,
    DOMAIN_SEARCH_EMAIL_TYPES,
    DOMAIN_SEARCH_SENIORITIES,
} from "./constants"
import type {HunterResult} from "./error"
import {
    buildDomainSearchQuery,
    buildFindEmailQuery,
    type DomainSearchParams,
    domainSearchParamsSchema,
    type FindEmailParams,
    findEmailParamsSchema,
} from "./params"
import {wrapHunter} from "./wrap"

export type {DomainSearchParams, FindEmailParams}

const logger = createLogger("hunter/client")

const emailFinderResponseSchema = z.object({
    data: z.object({email: z.string().nullable()}),
})

/** @see https://hunter.io/api-documentation/v2#email-verifier */
const emailVerificationSchema = z.object({
    status: z.enum(["valid", "invalid", "accept_all", "webmail", "disposable", "unknown"]),
    email: z.string(),
    score: z.number(),
    regexp: z.boolean(),
    gibberish: z.boolean(),
    disposable: z.boolean(),
    webmail: z.boolean(),
    mx_records: z.boolean(),
    smtp_server: z.boolean(),
    smtp_check: z.boolean(),
    accept_all: z.boolean(),
    block: z.boolean(),
})

export type EmailVerification = z.infer<typeof emailVerificationSchema>

const emailVerifierResponseSchema = z.object({
    data: emailVerificationSchema,
})

const domainSearchEmailSchema = z.object({
    value: z.string(),
    // Unknown enum values become null so one odd Hunter row doesn't fail the whole page.
    type: z.enum(DOMAIN_SEARCH_EMAIL_TYPES).nullable().catch(null),
    confidence: z.number().nullable(),
    first_name: z.string().nullable(),
    last_name: z.string().nullable(),
    position: z.string().nullable(),
    seniority: z.enum(DOMAIN_SEARCH_SENIORITIES).nullable().catch(null),
    department: z.enum(DOMAIN_SEARCH_DEPARTMENTS).nullable().catch(null),
})

const domainSearchResponseSchema = z.object({
    data: z.object({
        emails: z.array(domainSearchEmailSchema),
    }),
})

export type DomainSearchEmail = z.infer<typeof domainSearchEmailSchema>

export const hunter = {
    /** @see https://hunter.io/api-documentation/v2#email-finder */
    async findEmail(params: FindEmailParams): HunterResult<string | null> {
        const parsed = findEmailParamsSchema.safeParse(params)

        if (!parsed.success) {
            return errored({
                code: "INVALID_REQUEST",
                details: parsed.error.issues[0]?.message ?? null,
            })
        }

        const wrapped = await wrapHunter("/email-finder", buildFindEmailQuery(parsed.data))

        // Opt-out is "not found" for Finder so workflows can branch without failing the step.
        if (isErrored(wrapped) && wrapped.error.code === "CLAIMED_EMAIL") {
            return complete(null)
        }

        return bind(wrapped, (body) => {
            const response = emailFinderResponseSchema.safeParse(body)

            if (!response.success) {
                logger.error(
                    "unexpected email-finder response shape",
                    response.error.issues.map(({code, path}) => ({code, path}))
                )
                return errored({code: "UNEXPECTED_ERROR"})
            }

            return complete(response.data.data.email)
        })
    },

    /**
     * Fetches up to `limit` emails for a domain/company in a single request. The limit is
     * clamped to `DOMAIN_SEARCH_MAX_LIMIT`, Hunter's per-request maximum.
     *
     * @see https://hunter.io/api-documentation/v2#domain-search
     */
    async domainSearch(params: DomainSearchParams): HunterResult<DomainSearchEmail[]> {
        const parsed = domainSearchParamsSchema.safeParse(params)

        if (!parsed.success) {
            return errored({
                code: "INVALID_REQUEST",
                details: parsed.error.issues[0]?.message ?? null,
            })
        }

        const wrapped = await wrapHunter("/domain-search", buildDomainSearchQuery(parsed.data))

        return bind(wrapped, (body) => {
            const response = domainSearchResponseSchema.safeParse(body)

            if (!response.success) {
                logger.error(
                    "unexpected domain-search response shape",
                    response.error.issues.map(({code, path}) => ({code, path}))
                )
                return errored({code: "UNEXPECTED_ERROR"})
            }

            return complete(response.data.data.emails)
        })
    },

    /** @see https://hunter.io/api-documentation/v2#email-verifier */
    async verifyEmail({email}: {email: string}): HunterResult<EmailVerification> {
        const wrapped = await wrapHunter("/email-verifier", new URLSearchParams({email}))

        // Opt-out is a completed verification for Verifier so workflows can branch without failing.
        if (isErrored(wrapped) && wrapped.error.code === "CLAIMED_EMAIL") {
            return complete({
                status: "unknown",
                email,
                score: 0,
                regexp: false,
                gibberish: false,
                disposable: false,
                webmail: false,
                mx_records: false,
                smtp_server: false,
                smtp_check: false,
                accept_all: false,
                block: false,
            })
        }

        return bind(wrapped, (body) => {
            const response = emailVerifierResponseSchema.safeParse(body)

            if (!response.success) {
                logger.error(
                    "unexpected email-verifier response shape",
                    response.error.issues.map(({code, path}) => ({code, path}))
                )
                return errored({code: "UNEXPECTED_ERROR"})
            }

            return complete(response.data.data)
        })
    },
}
