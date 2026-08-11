import {isErrored} from "@attio/fetchable"
import {Workflows} from "attio/server"
import {hunter} from "../../../hunter/client"
import {isRetryable} from "../../../hunter/error"
import {hunterErrorMessage} from "../../../hunter/messages"
import {createLogger} from "../../../utils/logger"
import block from "./block"

const logger = createLogger("verify-email")

export default Workflows.defineWorkflowBlockExecute(block, async ({config}) => {
    const result = await hunter.verifyEmail({
        email: config.email.normalized,
    })

    if (isErrored(result)) {
        logger.error("verify-email failed", {error: result.error})
        return {
            type: "error",
            errorMessage: hunterErrorMessage(result.error),
            retryable: isRetryable(result.error),
        }
    }

    const verification = result.value
    const emailAddress = Workflows.OutcomeValue.emailAddress(verification.email)

    if (emailAddress === null) {
        logger.error("email-verifier returned an address that could not be parsed")
        return {
            type: "error",
            errorMessage: "Hunter returned an email address that could not be read.",
            retryable: false,
        }
    }

    return {
        type: "outcome",
        id: "success",
        data: {
            email_address: emailAddress,
            status: verification.status,
            score: verification.score,
            regexp: verification.regexp,
            gibberish: verification.gibberish,
            disposable: verification.disposable,
            webmail: verification.webmail,
            mx_records: verification.mx_records,
            smtp_server: verification.smtp_server,
            smtp_check: verification.smtp_check,
            accept_all: verification.accept_all,
            block: verification.block,
        },
    }
})
