import type {HunterError} from "./error"

/** User-facing copy for workflow step errors. Never include transport details. */
export function hunterErrorMessage(error: HunterError): string {
    switch (error.code) {
        case "INVALID_REQUEST":
            return error.details ?? "Hunter rejected the request. Check this step's configuration."
        case "CLIENT_ERROR":
            return "Hunter rejected the request. Check this step's configuration."
        case "UNAUTHORIZED":
            return "Hunter rejected the API key. Reconnect Hunter to fix this."
        case "RATE_LIMITED":
            return "Hunter's rate limit was reached. Try again shortly."
        case "CREDITS_EXHAUSTED":
            return "Your Hunter plan is out of credits. Upgrade the plan or wait for the allowance to reset."
        case "NETWORK_ERROR":
            return "Hunter could not be reached. Try again shortly."
        case "HUNTER_SERVER_ERROR":
            return "An unexpected error occurred when calling Hunter's API. Try again shortly."
        case "VERIFICATION_PENDING":
            return "Hunter is still verifying this email address. Try again shortly."
        case "CLAIMED_EMAIL":
            return "This email address cannot be used with Hunter because the owner has asked not to process it."
        case "UNEXPECTED_ERROR":
            return "An unexpected error occurred when calling Hunter's API."
    }
}
