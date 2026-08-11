import {describe, expect, it} from "vitest"
import {isRetryable} from "./error"

describe(isRetryable, () => {
    it("marks rate limits, transport failures, Hunter-side faults, and pending verification as retryable", () => {
        expect(isRetryable({code: "RATE_LIMITED"})).toBe(true)
        expect(isRetryable({code: "NETWORK_ERROR"})).toBe(true)
        expect(isRetryable({code: "HUNTER_SERVER_ERROR"})).toBe(true)
        expect(isRetryable({code: "VERIFICATION_PENDING"})).toBe(true)
    })

    it("does not mark configuration or plan failures as retryable", () => {
        expect(isRetryable({code: "UNAUTHORIZED"})).toBe(false)
        expect(isRetryable({code: "CREDITS_EXHAUSTED"})).toBe(false)
        expect(isRetryable({code: "INVALID_REQUEST", details: null})).toBe(false)
        expect(isRetryable({code: "CLIENT_ERROR"})).toBe(false)
        expect(isRetryable({code: "CLAIMED_EMAIL"})).toBe(false)
        expect(isRetryable({code: "UNEXPECTED_ERROR"})).toBe(false)
    })
})
