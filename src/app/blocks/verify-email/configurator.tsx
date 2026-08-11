import {Workflows} from "attio/client"
import type {ReactElement} from "react"
import block from "./block"

export default Workflows.defineConfigurator(block, (workflowBlock): ReactElement => {
    const {EmailAddressInput, Outcome} = Workflows.useConfigurator(workflowBlock)

    return (
        <>
            <EmailAddressInput name="email" label="Email address" />
            <Outcome
                id="success"
                label="Success"
                schema={Workflows.OutcomeSchema.struct({
                    email_address: Workflows.OutcomeSchema.emailAddress().title("Email address"),
                    status: Workflows.OutcomeSchema.stringEnum([
                        "valid",
                        "invalid",
                        "accept_all",
                        "webmail",
                        "disposable",
                        "unknown",
                    ]).title("Status"),
                    score: Workflows.OutcomeSchema.number().title("Score"),
                    regexp: Workflows.OutcomeSchema.boolean().title("Valid format"),
                    gibberish: Workflows.OutcomeSchema.boolean().title("Gibberish"),
                    disposable: Workflows.OutcomeSchema.boolean().title("Disposable"),
                    webmail: Workflows.OutcomeSchema.boolean().title("Webmail"),
                    mx_records: Workflows.OutcomeSchema.boolean().title("MX records"),
                    smtp_server: Workflows.OutcomeSchema.boolean().title("SMTP server"),
                    smtp_check: Workflows.OutcomeSchema.boolean().title("SMTP check"),
                    accept_all: Workflows.OutcomeSchema.boolean().title("Accept all"),
                    block: Workflows.OutcomeSchema.boolean().title("Blocked"),
                })}
            />
        </>
    )
})
