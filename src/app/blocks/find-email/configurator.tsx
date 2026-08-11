import {Workflows} from "attio/client"
import type {ReactElement} from "react"
import block from "./block"

export default Workflows.defineConfigurator(block, (workflowBlock): ReactElement => {
    const {TextInput, DomainInput, PersonalNameInput, Outcome} =
        Workflows.useConfigurator(workflowBlock)

    return (
        <>
            <TextInput name="linkedin_url" label="LinkedIn URL" />
            <PersonalNameInput name="personal_name" label="Person's name" />
            <DomainInput name="company_domain" label="Company domain" />
            <TextInput name="company_name" label="Company name" />
            <Outcome
                id="email-found"
                label="Email found"
                schema={{
                    email_address: Workflows.OutcomeSchema.emailAddress().title("Email address"),
                }}
            />
            <Outcome id="email-not-found" label="Email not found" schema={{}} />
        </>
    )
})
