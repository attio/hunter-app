import {isErrored} from "@attio/fetchable"
import {Workflows} from "attio/server"
import {hunter} from "../../../hunter/client"
import {isRetryable} from "../../../hunter/error"
import {hunterErrorMessage} from "../../../hunter/messages"
import {createLogger} from "../../../utils/logger"
import block from "./block"

const logger = createLogger("find-email")

export default Workflows.defineWorkflowBlockExecute(block, async ({config}) => {
    const result = await hunter.findEmail({
        domain: config.company_domain?.root,
        company: config.company_name,
        linkedinUrl: config.linkedin_url,
        firstName: config.personal_name?.first_name,
        lastName: config.personal_name?.last_name,
        fullName: config.personal_name?.full_name,
    })

    if (isErrored(result)) {
        logger.error("find-email failed", {error: result.error})
        return {
            type: "error",
            errorMessage: hunterErrorMessage(result.error),
            retryable: isRetryable(result.error),
        }
    }

    if (result.value === null) {
        return {type: "outcome", id: "email-not-found", data: null}
    }

    const emailAddress = Workflows.OutcomeValue.emailAddress(result.value)

    if (emailAddress === null) {
        logger.error("email-finder returned an address that could not be parsed")
        return {
            type: "error",
            errorMessage: "Hunter returned an email address that could not be read.",
            retryable: false,
        }
    }

    return {type: "outcome", id: "email-found", data: {email_address: emailAddress}}
})
