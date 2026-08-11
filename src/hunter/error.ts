import type {AsyncResult} from "@attio/fetchable"

/** @see https://hunter.io/api-documentation/v2#errors */
export type HunterError =
    | {code: "INVALID_REQUEST"; details: string | null}
    | {code: "UNAUTHORIZED"}
    | {code: "RATE_LIMITED"}
    | {code: "CREDITS_EXHAUSTED"}
    | {code: "CLIENT_ERROR"}
    | {code: "NETWORK_ERROR"}
    | {code: "HUNTER_SERVER_ERROR"}
    | {code: "VERIFICATION_PENDING"}
    | {code: "CLAIMED_EMAIL"}
    | {code: "UNEXPECTED_ERROR"}

export type HunterResult<TValue> = AsyncResult<TValue, HunterError>

/** Workflow step `retryable` flag. Exhaustive on purpose. */
export function isRetryable(error: HunterError): boolean {
    switch (error.code) {
        case "RATE_LIMITED":
        case "NETWORK_ERROR":
        case "HUNTER_SERVER_ERROR":
        case "VERIFICATION_PENDING":
            return true
        case "INVALID_REQUEST":
        case "UNAUTHORIZED":
        case "CREDITS_EXHAUSTED":
        case "CLIENT_ERROR":
        case "CLAIMED_EMAIL":
        case "UNEXPECTED_ERROR":
            return false
    }
}
