// Source: VT_project.txt, Figure 4. Report diagram reproduced without changing relationships.
import { writeDiagram } from "./write-diagram.mjs";

export const title = "Figure 4: Officer vs. Supervisor access model";
export const diagram = "flowchart TD\n    U[Signed-in profile] --> ROLE{Role?}\n    ROLE -- Officer --> OD[Authorized set of departments]\n    ROLE -- Supervisor --> SD[Exactly one assigned department]\n    OD --> O1[View active + archived machines]\n    OD --> O2[Create / edit / archive / retire machines]\n    OD --> O3[Operate parts, maintenance, repairs, reports]\n    SD --> S1[View active records in own department]\n    SD --> S2[Operate parts, maintenance, repairs]\n    SD -.-> S3[No machine creation, no archived view]\n    O1 --> RLS[(PostgreSQL RLS policy check)]\n    O2 --> RLS\n    O3 --> RLS\n    S1 --> RLS\n    S2 --> RLS";

await writeDiagram("04-access", title, diagram);
