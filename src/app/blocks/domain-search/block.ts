import {Workflows} from "attio"
import {
    DOMAIN_SEARCH_DEPARTMENTS,
    DOMAIN_SEARCH_EMAIL_TYPES,
    DOMAIN_SEARCH_SENIORITIES,
} from "../../../hunter/constants"

export default Workflows.defineWorkflowBlock({
    type: "step",
    id: "domain-search",
    title: "Domain search",
    description: "Finds email addresses associated with a company domain or name",
    configSchema: Workflows.ConfigSchema.struct({
        company_domain: Workflows.ConfigSchema.domain().optional(),
        company_name: Workflows.ConfigSchema.string().optional(),
        email_type: Workflows.ConfigSchema.stringEnum([...DOMAIN_SEARCH_EMAIL_TYPES]).optional(),
        seniority: Workflows.ConfigSchema.array(
            Workflows.ConfigSchema.struct({
                value: Workflows.ConfigSchema.stringEnum([...DOMAIN_SEARCH_SENIORITIES]),
            })
        ),
        department: Workflows.ConfigSchema.array(
            Workflows.ConfigSchema.struct({
                value: Workflows.ConfigSchema.stringEnum([...DOMAIN_SEARCH_DEPARTMENTS]),
            })
        ),
        limit: Workflows.ConfigSchema.number().optional(),
    }),
})
