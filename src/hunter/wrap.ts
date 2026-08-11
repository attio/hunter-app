import {type AsyncResult, complete, errored} from "@attio/fetchable"
import {getWorkspaceConnection} from "attio/server"
import {z} from "zod"
import {createLogger} from "../utils/logger"
import {type HunterError} from "./error"

const logger = createLogger("hunter/wrap")
const HUNTER_API_BASE_URL = "https://api.hunter.io/v2"

/** @see https://hunter.io/api-documentation/v2#errors */
const errorBodySchema = z.object({
    errors: z.array(z.object({details: z.string()})),
})

function extractErrorDetails(body: unknown): string | null {
    const parsed = errorBodySchema.safeParse(body)
    return parsed.success ? (parsed.data.errors[0]?.details ?? null) : null
}

function mapStatusToError(status: number, body: unknown): HunterError {
    switch (status) {
        case 400:
        case 422:
            return {code: "INVALID_REQUEST", details: extractErrorDetails(body)}
        case 401:
            return {code: "UNAUTHORIZED"}
        case 403:
            return {code: "RATE_LIMITED"}
        case 429:
            return {code: "CREDITS_EXHAUSTED"}
        case 202:
            return {code: "VERIFICATION_PENDING"}
        case 222:
            // Email Verifier: remote SMTP gave an unexpected response; Hunter recommends retrying.
            return {code: "HUNTER_SERVER_ERROR"}
        case 451:
            return {code: "CLAIMED_EMAIL"}
    }

    if (status >= 400 && status < 500) {
        return {code: "CLIENT_ERROR"}
    }

    return {code: "HUNTER_SERVER_ERROR"}
}

function safeParseJson(text: string): unknown {
    try {
        return JSON.parse(text)
    } catch {
        return undefined
    }
}

async function requestOnce(url: string, apiKey: string): AsyncResult<unknown, HunterError> {
    let response: Response
    try {
        response = await fetch(url, {
            headers: {"X-API-KEY": apiKey, accept: "application/json"},
        })
    } catch {
        logger.error("network error calling the Hunter API")
        return errored({code: "NETWORK_ERROR"})
    }

    let text: string
    try {
        text = await response.text()
    } catch {
        logger.error("failed to read the Hunter API response body")
        return errored({code: "NETWORK_ERROR"})
    }

    const body = text === "" ? undefined : safeParseJson(text)

    // Hunter uses non-200 2xx codes as semantic signals (202 pending, 222 SMTP fault), so
    // `response.ok` is not enough — only a 200 is a completed success payload.
    if (response.status !== 200) {
        return errored(mapStatusToError(response.status, body))
    }

    if (body === undefined) {
        logger.error("Hunter API returned a success response that was not JSON")
        return errored({code: "UNEXPECTED_ERROR"})
    }

    return complete(body)
}

export async function wrapHunter(
    path: string,
    query?: URLSearchParams
): AsyncResult<unknown, HunterError> {
    const apiKey = getWorkspaceConnection().value
    const queryString = query?.toString() ?? ""
    const url =
        queryString === ""
            ? `${HUNTER_API_BASE_URL}${path}`
            : `${HUNTER_API_BASE_URL}${path}?${queryString}`

    return requestOnce(url, apiKey)
}
