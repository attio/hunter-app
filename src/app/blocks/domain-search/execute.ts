import {isErrored} from "@attio/fetchable"
import {Workflows} from "attio/server"
import {hunter} from "../../../hunter/client"
import {isRetryable} from "../../../hunter/error"
import {hunterErrorMessage} from "../../../hunter/messages"
import {createLogger} from "../../../utils/logger"
import block from "./block"

const logger = createLogger("domain-search")

export default Workflows.defineWorkflowBlockExecute(block, async ({config}) => {
    const result = await hunter.domainSearch({
        domain: config.company_domain?.root,
        company: config.company_name,
        type: config.email_type,
        seniority: config.seniority,
        department: config.department,
        limit: config.limit,
    })

    if (isErrored(result)) {
        logger.error("domain-search failed", {error: result.error})
        return {
            type: "error",
            errorMessage: hunterErrorMessage(result.error),
            retryable: isRetryable(result.error),
        }
    }

    if (result.value.length === 0) {
        return {type: "outcome", id: "emails-not-found", data: null}
    }

    const emails = result.value
        .map((email) => {
            const emailAddress = Workflows.OutcomeValue.emailAddress(email.value)

            if (emailAddress === null) {
                logger.error("domain-search returned an address that could not be parsed")
                return null
            }

            return {
                email_address: emailAddress,
                first_name: email.first_name ?? undefined,
                last_name: email.last_name ?? undefined,
                position: email.position ?? undefined,
                type: email.type ?? undefined,
                confidence: email.confidence ?? undefined,
                seniority: email.seniority ?? undefined,
                department: email.department ?? undefined,
            }
        })
        .filter((email) => email !== null)

    if (emails.length === 0) {
        return {
            type: "error",
            errorMessage: "Hunter returned email addresses that could not be read.",
            retryable: false,
        }
    }

    return {type: "outcome", id: "emails-found", data: {emails}}
})
