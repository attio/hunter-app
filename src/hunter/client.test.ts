import {complete, errored, isErrored} from "@attio/fetchable"
import {afterEach, beforeEach, describe, expect, it, vi} from "vitest"
import {hunter} from "./client"

vi.mock("./wrap", () => ({
    wrapHunter: vi.fn(),
}))

import {wrapHunter} from "./wrap"

const wrapHunterMock = vi.mocked(wrapHunter)

function emailRow(value: string) {
    return {
        value,
        type: "personal" as const,
        confidence: 90,
        first_name: "Ada",
        last_name: "Lovelace",
        position: "Engineer",
        seniority: "senior",
        department: "it",
    }
}

describe(hunter.verifyEmail, () => {
    beforeEach(() => {
        wrapHunterMock.mockReset()
    })

    it("maps CLAIMED_EMAIL to a synthetic unknown success", async () => {
        wrapHunterMock.mockResolvedValue(errored({code: "CLAIMED_EMAIL"}))

        const result = await hunter.verifyEmail({email: "opted-out@example.com"})

        expect(isErrored(result)).toBe(false)
        if (isErrored(result)) return

        expect(result.value).toEqual({
            status: "unknown",
            email: "opted-out@example.com",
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
    })

    it("passes through a normal verification payload", async () => {
        wrapHunterMock.mockResolvedValue(
            complete({
                data: {
                    status: "valid",
                    email: "ada@example.com",
                    score: 92,
                    regexp: true,
                    gibberish: false,
                    disposable: false,
                    webmail: false,
                    mx_records: true,
                    smtp_server: true,
                    smtp_check: true,
                    accept_all: false,
                    block: false,
                },
            })
        )

        const result = await hunter.verifyEmail({email: "ada@example.com"})

        expect(isErrored(result)).toBe(false)
        if (isErrored(result)) return
        expect(result.value.status).toBe("valid")
        expect(result.value.score).toBe(92)
    })
})

describe(hunter.findEmail, () => {
    beforeEach(() => {
        wrapHunterMock.mockReset()
    })

    it("maps CLAIMED_EMAIL to null (not found)", async () => {
        wrapHunterMock.mockResolvedValue(errored({code: "CLAIMED_EMAIL"}))

        const result = await hunter.findEmail({
            domain: "example.com",
            firstName: "Ada",
            lastName: "Lovelace",
        })

        expect(isErrored(result)).toBe(false)
        if (isErrored(result)) return
        expect(result.value).toBeNull()
    })
})

describe(hunter.domainSearch, () => {
    beforeEach(() => {
        wrapHunterMock.mockReset()
    })

    afterEach(() => {
        vi.unstubAllGlobals()
    })

    it("rejects a limit above the maximum without calling Hunter", async () => {
        const result = await hunter.domainSearch({domain: "stripe.com", limit: 150})

        expect(wrapHunterMock).not.toHaveBeenCalled()
        expect(isErrored(result)).toBe(true)
        if (isErrored(result)) {
            expect(result.error).toEqual({
                code: "INVALID_REQUEST",
                details: "The limit must be 100 or lower.",
            })
        }
    })

    it("requests the configured limit", async () => {
        wrapHunterMock.mockResolvedValueOnce(
            complete({
                data: {
                    emails: Array.from({length: 50}, (_, i) => emailRow(`a${i}@stripe.com`)),
                },
            })
        )

        const result = await hunter.domainSearch({domain: "stripe.com", limit: 50})

        expect(isErrored(result)).toBe(false)
        if (!isErrored(result)) {
            expect(result.value).toHaveLength(50)
        }

        const params = wrapHunterMock.mock.calls[0]![1] as URLSearchParams
        expect(params.get("limit")).toBe("50")
    })

    it("returns an empty list when Hunter finds nothing", async () => {
        wrapHunterMock.mockResolvedValue(
            complete({
                data: {emails: []},
            })
        )

        const result = await hunter.domainSearch({domain: "example.com"})

        expect(isErrored(result)).toBe(false)
        if (!isErrored(result)) {
            expect(result.value).toEqual([])
        }
    })
})
