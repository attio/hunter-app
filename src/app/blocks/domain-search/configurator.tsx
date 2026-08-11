import {Workflows} from "attio/client"
import type {ReactElement} from "react"
import {
    DOMAIN_SEARCH_DEPARTMENTS,
    DOMAIN_SEARCH_EMAIL_TYPES,
    DOMAIN_SEARCH_SENIORITIES,
} from "../../../hunter/constants"
import block from "./block"

const emailTypeOptions = DOMAIN_SEARCH_EMAIL_TYPES.map((value) => ({
    label: value === "personal" ? "Personal" : "Generic",
    value,
}))

const seniorityOptions = DOMAIN_SEARCH_SENIORITIES.map((value) => ({
    label: value.charAt(0).toUpperCase() + value.slice(1),
    value,
}))

const departmentLabels: Record<(typeof DOMAIN_SEARCH_DEPARTMENTS)[number], string> = {
    executive: "Executive",
    it: "IT",
    finance: "Finance",
    management: "Management",
    sales: "Sales",
    legal: "Legal",
    support: "Support",
    hr: "HR",
    marketing: "Marketing",
    communication: "Communication",
    education: "Education",
    design: "Design",
    health: "Health",
    operations: "Operations",
}

const departmentOptions = DOMAIN_SEARCH_DEPARTMENTS.map((value) => ({
    label: departmentLabels[value],
    value,
}))

export default Workflows.defineConfigurator(block, (workflowBlock): ReactElement => {
    const {TextInput, DomainInput, ComboboxInput, CollectionInput, NumberInput, Outcome} =
        Workflows.useConfigurator(workflowBlock, {seniority: [], department: []})

    return (
        <>
            <DomainInput name="company_domain" label="Company domain" />
            <TextInput name="company_name" label="Company name" />
            <ComboboxInput
                name="email_type"
                label="Email type"
                disableVariables
                disableSearch
                options={emailTypeOptions}
            />
            <CollectionInput
                name="seniority"
                label="Seniority (optional)"
                addItemLabel="Add seniority"
            >
                {(item) => (
                    <ComboboxInput
                        name={`${item}.value`}
                        label="Seniority"
                        disableVariables
                        disableSearch
                        options={seniorityOptions}
                    />
                )}
            </CollectionInput>
            <CollectionInput
                name="department"
                label="Department (optional)"
                addItemLabel="Add department"
            >
                {(item) => (
                    <ComboboxInput
                        name={`${item}.value`}
                        label="Department"
                        disableVariables
                        disableSearch
                        options={departmentOptions}
                    />
                )}
            </CollectionInput>
            <NumberInput name="limit" label="Limit" placeholder="10" />
            <Outcome
                id="emails-found"
                label="Emails found"
                schema={{
                    emails: Workflows.OutcomeSchema.array(
                        Workflows.OutcomeSchema.struct({
                            email_address:
                                Workflows.OutcomeSchema.emailAddress().title("Email address"),
                            first_name: Workflows.OutcomeSchema.string()
                                .optional()
                                .title("First name"),
                            last_name: Workflows.OutcomeSchema.string()
                                .optional()
                                .title("Last name"),
                            position: Workflows.OutcomeSchema.string().optional().title("Position"),
                            type: Workflows.OutcomeSchema.stringEnum([...DOMAIN_SEARCH_EMAIL_TYPES])
                                .optional()
                                .title("Type"),
                            confidence: Workflows.OutcomeSchema.number()
                                .optional()
                                .title("Confidence"),
                            seniority: Workflows.OutcomeSchema.stringEnum([
                                ...DOMAIN_SEARCH_SENIORITIES,
                            ])
                                .optional()
                                .title("Seniority"),
                            department: Workflows.OutcomeSchema.stringEnum([
                                ...DOMAIN_SEARCH_DEPARTMENTS,
                            ])
                                .optional()
                                .title("Department"),
                        })
                    ).title("Emails"),
                }}
            />
            <Outcome id="emails-not-found" label="Emails not found" schema={null} />
        </>
    )
})
