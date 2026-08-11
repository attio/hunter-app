import {Workflows} from "attio"

export default Workflows.defineWorkflowBlock({
    type: "step",
    id: "verify-email",
    title: "Verify email",
    description: "Verifies an email address and returns its status, score, and flags",
    configSchema: Workflows.ConfigSchema.struct({
        email: Workflows.ConfigSchema.emailAddress(),
    }),
})
