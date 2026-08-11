import {Workflows} from "attio"

export default Workflows.defineWorkflowBlock({
    type: "step",
    id: "find-email",
    title: "Find email",
    description: "Finds the most likely work email from a company, a name, or a LinkedIn URL",
    // Every field is optional because Hunter accepts several combinations: a company (domain or
    // name) plus a person's name, or a LinkedIn URL on its own. `execute` checks the combination
    // is usable before spending a request.
    configSchema: Workflows.ConfigSchema.struct({
        company_domain: Workflows.ConfigSchema.domain().optional(),
        company_name: Workflows.ConfigSchema.string().optional(),
        linkedin_url: Workflows.ConfigSchema.string().optional(),
        personal_name: Workflows.ConfigSchema.personalName().optional(),
    }),
})
