import {isErrored} from "@attio/fetchable"
import {afterEach, describe, expect, it, vi} from "vitest"
import {wrapHunter} from "./wrap"

function jsonResponse(status: number, body: unknown): Response {
    return new Response(JSON.stringify(body), {
        status,
        headers: {"content-type": "application/json"},
    })
}

describe(wrapHunter, () => {
    afterEach(() => {
        vi.unstubAllGlobals()
    })

    it("maps known Hunter status codes onto semantic errors", async () => {
        const cases: Array<{status: number; code: string}> = [
            {status: 400, code: "INVALID_REQUEST"},
            {status: 401, code: "UNAUTHORIZED"},
            {status: 403, code: "RATE_LIMITED"},
            {status: 429, code: "CREDITS_EXHAUSTED"},
            {status: 404, code: "CLIENT_ERROR"},
            {status: 202, code: "VERIFICATION_PENDING"},
            {status: 222, code: "HUNTER_SERVER_ERROR"},
            {status: 451, code: "CLAIMED_EMAIL"},
            {status: 503, code: "HUNTER_SERVER_ERROR"},
        ]

        for (const {status, code} of cases) {
            vi.stubGlobal(
                "fetch",
                vi.fn().mockResolvedValue(jsonResponse(status, {errors: [{details: "x"}]}))
            )

            const result = await wrapHunter("/email-finder")
            expect(isErrored(result) && result.error.code).toBe(code)
        }
    })

    it("surfaces Hunter's error details on an invalid request", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn().mockResolvedValue(
                jsonResponse(400, {
                    errors: [{id: "pagination_error", code: 400, details: "The limit is invalid."}],
                })
            )
        )

        const result = await wrapHunter("/domain-search")

        expect(isErrored(result) && result.error).toEqual({
            code: "INVALID_REQUEST",
            details: "The limit is invalid.",
        })
    })

    it("falls back to null details when the error body is not in Hunter's format", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn().mockResolvedValue(jsonResponse(400, {message: "unexpected shape"}))
        )

        const result = await wrapHunter("/domain-search")

        expect(isErrored(result) && result.error).toEqual({code: "INVALID_REQUEST", details: null})
    })

    it("does not retry transient errors in-process", async () => {
        const fetchMock = vi
            .fn()
            .mockResolvedValue(jsonResponse(403, {errors: [{details: "slow down"}]}))
        vi.stubGlobal("fetch", fetchMock)

        const result = await wrapHunter("/email-finder")

        expect(fetchMock).toHaveBeenCalledTimes(1)
        expect(isErrored(result) && result.error.code).toBe("RATE_LIMITED")
    })

    it("maps a fetch rejection to NETWORK_ERROR", async () => {
        vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("socket hang up")))

        const result = await wrapHunter("/email-finder")

        expect(isErrored(result) && result.error.code).toBe("NETWORK_ERROR")
    })

    it("sends the workspace connection as X-API-KEY", async () => {
        const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, {data: {email: null}}))
        vi.stubGlobal("fetch", fetchMock)

        await wrapHunter("/email-finder")

        expect(fetchMock).toHaveBeenCalledWith(
            "https://api.hunter.io/v2/email-finder",
            expect.objectContaining({
                headers: expect.objectContaining({"X-API-KEY": "workspace-token"}),
            })
        )
    })
})
