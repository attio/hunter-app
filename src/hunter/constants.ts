/** Email Finder `max_duration` query param in seconds. */
export const HUNTER_MAX_REQUEST_DURATION_SECONDS = 10

/**
 * Default total emails returned by Domain Search when the step omits `limit`. Also the most
 * Hunter's Free plan allows per search — anything higher is rejected with a 400 on those plans.
 */
export const DOMAIN_SEARCH_DEFAULT_LIMIT = 10

/**
 * Hard ceiling on emails a Domain Search step will return, matching Hunter's per-request
 * maximum for the `limit` param.
 */
export const DOMAIN_SEARCH_MAX_LIMIT = 100

export const DOMAIN_SEARCH_EMAIL_TYPES = ["personal", "generic"] as const

export const DOMAIN_SEARCH_SENIORITIES = ["junior", "senior", "executive"] as const

export const DOMAIN_SEARCH_DEPARTMENTS = [
    "executive",
    "it",
    "finance",
    "management",
    "sales",
    "legal",
    "support",
    "hr",
    "marketing",
    "communication",
    "education",
    "design",
    "health",
    "operations",
] as const
